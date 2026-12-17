"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ensureDatabase, getSql } from "@/lib/db";
import { getMediaWithUsage } from "@/lib/data";
import { deleteObject } from "@/lib/s3";
import type { ActionResult } from "@/lib/types";

type Row = Record<string, unknown>;

export async function deleteMedia(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await ensureDatabase();
    const sql = getSql();
    const rows = (await sql`SELECT id, url, key FROM media WHERE id = ${id} LIMIT 1`) as Row[];
    const row = rows[0];
    if (!row) return { ok: false, error: "Media item not found." };

    const all = await getMediaWithUsage();
    const item = all.find((entry) => entry.id === id);
    if (item?.used) {
      return {
        ok: false,
        error: `This image is still in use (${item.usedIn.slice(0, 3).join(", ")}). Remove those references before deleting it.`,
      };
    }

    if (row.key) {
      try {
        await deleteObject(String(row.key));
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (message.includes("not configured")) {
          return { ok: false, error: "Object storage is not configured, so the uploaded file could not be removed." };
        }
        console.error("S3 delete failed", error);
        return { ok: false, error: "Could not delete the file from object storage. Nothing was removed." };
      }
    }

    await sql`DELETE FROM media WHERE id = ${id}`;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    console.error("Delete media failed", error);
    return { ok: false, error: "Could not delete the media item." };
  }
}
