import type {
  Project,
  ProjectInsert,
  ProjectUpdate,
  SiteConfig,
  SiteConfigUpdate,
} from '../types/database';
import {
  buildStorageObjectPath,
  extractStoragePathFromPublicUrl,
  type MediaFolder,
  type ReorderPatch,
} from './adminCms';
import { validateUploadFile, type UploadCategory } from './format';
import { isSupabaseConfigured, STORAGE_BUCKET, supabase } from './supabase';

export type AdminApiResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface UploadedMediaResult {
  publicUrl: string;
  storagePath: string;
}

function requireSupabase() {
  if (!supabase || !isSupabaseConfigured) {
    return null;
  }
  return supabase;
}

export async function uploadPortfolioMedia(
  file: File,
  category: UploadCategory,
  folder: MediaFolder
): Promise<AdminApiResult<UploadedMediaResult>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  const validation = validateUploadFile(file, category);
  if (!validation.ok) {
    return { ok: false, error: validation.error };
  }

  const storagePath = buildStorageObjectPath(folder, file.name);
  const { error: uploadError } = await client.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined,
    });

  if (uploadError) {
    return { ok: false, error: uploadError.message };
  }

  const { data } = client.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
  return {
    ok: true,
    data: {
      publicUrl: data.publicUrl,
      storagePath,
    },
  };
}

/**
 * Best-effort cleanup of a previously uploaded asset inside `portfolio-media`.
 * Safely ignores external URLs, local `/defaults/` assets, or already-deleted objects.
 */
export async function cleanupReplacedMediaUrl(
  previousUrl: string | null | undefined,
  nextUrl: string | null | undefined
): Promise<void> {
  if (!previousUrl || previousUrl === nextUrl) return;
  const client = requireSupabase();
  if (!client) return;

  const storagePath = extractStoragePathFromPublicUrl(
    previousUrl,
    STORAGE_BUCKET
  );
  if (!storagePath) return;

  try {
    await client.storage.from(STORAGE_BUCKET).remove([storagePath]);
  } catch {
    // Best-effort cleanup should never block a successful CMS save.
  }
}

export async function createProject(
  payload: ProjectInsert
): Promise<AdminApiResult<Project>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  const { data, error } = await client
    .from('projects')
    .insert(payload)
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? 'Failed to create project.',
    };
  }

  return { ok: true, data: data as Project };
}

export async function updateProject(
  id: string,
  payload: ProjectUpdate
): Promise<AdminApiResult<Project>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  const { data, error } = await client
    .from('projects')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? 'Failed to update project.',
    };
  }

  return { ok: true, data: data as Project };
}

export async function deleteProject(
  id: string
): Promise<AdminApiResult<null>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  const { error } = await client.from('projects').delete().eq('id', id);
  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, data: null };
}

export async function reorderProjects(
  patches: readonly ReorderPatch[]
): Promise<AdminApiResult<null>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  if (patches.length === 0) {
    return { ok: true, data: null };
  }

  const results = await Promise.all(
    patches.map((patch) =>
      client
        .from('projects')
        .update({ sort_order: patch.sort_order })
        .eq('id', patch.id)
    )
  );

  const failed = results.find((result) => result.error);
  if (failed?.error) {
    return { ok: false, error: failed.error.message };
  }

  return { ok: true, data: null };
}

export async function seedStarterProjects(
  inserts: readonly ProjectInsert[]
): Promise<AdminApiResult<Project[]>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  const { data, error } = await client
    .from('projects')
    .insert([...inserts])
    .select('*');

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? 'Failed to seed starter projects.',
    };
  }

  return { ok: true, data: data as Project[] };
}

export async function updateSiteConfig(
  patch: SiteConfigUpdate
): Promise<AdminApiResult<SiteConfig>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  const { data, error } = await client
    .from('site_config')
    .update(patch)
    .eq('id', 1)
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? 'Failed to update site configuration.',
    };
  }

  return { ok: true, data: data as SiteConfig };
}

export async function updateAdminEmail(
  newEmail: string
): Promise<AdminApiResult<string>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  const basePath = import.meta.env.BASE_URL || '/';
  const emailRedirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}${basePath}`
      : undefined;

  const { error } = await client.auth.updateUser(
    { email: newEmail },
    emailRedirectTo ? { emailRedirectTo } : undefined
  );

  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    data: `Confirmation link sent to ${newEmail}. Your Admin UUID privileges remain active throughout the change.`,
  };
}

export async function updateAdminPassword(
  newPassword: string
): Promise<AdminApiResult<string>> {
  const client = requireSupabase();
  if (!client) {
    return {
      ok: false,
      error: 'Supabase is not configured in this environment.',
    };
  }

  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    data: 'Admin password updated successfully.',
  };
}
