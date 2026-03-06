// ─────────────────────────────────────────────────────────────
// FILE: app/api/versions/route.ts
// SPRINT 3 — Git-Tree Version History
//
// GOAL: Fix a bug in the DELETE endpoint where deleting a version
// that had children would orphan those children — they'd still exist
// in the database but their parent_version_id would point to a deleted row.
//
// HOW: Before deleting a version, we now reassign all of its children
// to point to the deleted version's own parent (the "grandparent").
// This keeps the tree intact. Example:
//   Before: A → B → C     Delete B →  A → C  ✅  (C re-parented to A)
//   Before (buggy): A → B → C    Delete B →  A, orphaned C  ❌
// ─────────────────────────────────────────────────────────────

import { auth } from "@clerk/nextjs/server"
import { NextRequest, NextResponse } from "next/server"
import { pool, ensureUserWithDefaults } from "@/lib/db"
import { IdQuerySchema, SaveVersionSchema, VersionsArraySchema } from "@/lib/schemas"
import type { VersionGroup } from "@/lib/types"

// GET /api/versions — returns all versions for the current user, grouped by resume
export async function GET() {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { rows } = await pool.query(
    `SELECT id, user_id, resume_group_id, parent_version_id, group_name, name, snapshot, created_at 
     FROM versions 
     WHERE user_id = $1 
     ORDER BY created_at DESC`,
    [userId]
  )

  // Validate the database rows against our expected schema
  const result = VersionsArraySchema.safeParse(rows)
  if (!result.success) {
    return NextResponse.json(
      { error: "Data validation failed", issues: result.error.issues },
      { status: 500 }
    )
  }

  // Build the groupMap: one entry per resume_group_id
  // groupMap key = resume_group_id, value = { group_name, versions: [] }
  const groupMap = new Map<string, VersionGroup>()
  for (const version of result.data) {
    const groupId = version.resume_group_id
    if (!groupMap.has(groupId)) {
      groupMap.set(groupId, {
        resume_group_id: groupId,
        group_name: version.group_name,
        versions: [],
      })
    }
    groupMap.get(groupId)!.versions.push({
      ...version,
      // Normalize created_at to always be a string (postgres may return a Date object)
      created_at: typeof version.created_at === 'string' ? version.created_at : version.created_at.toISOString(),
    })
  }

  return NextResponse.json(Array.from(groupMap.values()), { status: 200 })
}

// POST /api/versions — snapshot the current working state as a named version
export async function POST(request: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  await ensureUserWithDefaults(userId)

  const body = await request.json()
  const result = SaveVersionSchema.safeParse(body)
  if (!result.success) {
    return NextResponse.json({ error: "Validation failed", issues: result.error.issues }, { status: 400 })
  }

  const { group_name, name, parent_version_id } = result.data

  let resume_group_id: string | null = null
  let resolved_group_name: string = group_name || ''

  if (parent_version_id) {
    // If a parent is provided, inherit its resume_group_id and group_name.
    // This is how subsequent saves to the same resume stay in the same group.
    const { rows: parentRows } = await pool.query(
      `SELECT resume_group_id, group_name FROM versions WHERE id = $1 AND user_id = $2`,
      [parent_version_id, userId]
    )

    if (parentRows.length > 0) {
      resume_group_id = parentRows[0].resume_group_id
      resolved_group_name = parentRows[0].group_name
    }
  }

  if (!resume_group_id && !group_name) {
    return NextResponse.json({ error: "Resume name is required for new resumes" }, { status: 400 })
  }

  // Prevent duplicate resume names within the same user
  if (!resume_group_id) {
    const { rows: existingRows } = await pool.query(
      `SELECT DISTINCT resume_group_id FROM versions WHERE user_id = $1 AND group_name = $2`,
      [userId, resolved_group_name]
    )
    if (existingRows.length > 0) {
      return NextResponse.json(
        { error: "A resume with this name already exists. Please choose a different name." },
        { status: 409 }
      )
    }
  }

  // Take a snapshot of the user's current working state
  let { rows } = await pool.query(
    `SELECT state, updated_at FROM working_state WHERE user_id = $1`,
    [userId]
  )

  if (rows.length === 0)
    return NextResponse.json({ error: "Working state not found" }, { status: 404 })

  const state = rows[0].state
  const updated_at = rows[0].updated_at

  // Insert the new version — two paths depending on whether it belongs to an existing group
  if (resume_group_id) {
    ({ rows } = await pool.query(
      `INSERT INTO versions (user_id, resume_group_id, parent_version_id, group_name, name, snapshot, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
       RETURNING id, user_id, resume_group_id, parent_version_id, group_name, name, snapshot, created_at`,
      [userId, resume_group_id, parent_version_id, resolved_group_name, name, state, updated_at]
    ))
  } else {
    // New resume — postgres generates a new resume_group_id (UUID default)
    ({ rows } = await pool.query(
      `INSERT INTO versions (user_id, parent_version_id, group_name, name, snapshot, created_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6)
       RETURNING id, user_id, resume_group_id, parent_version_id, group_name, name, snapshot, created_at`,
      [userId, parent_version_id || null, resolved_group_name, name, state, updated_at]
    ))
  }

  return NextResponse.json(rows[0], { status: 201 })
}

// DELETE /api/versions?id=<uuid> — delete a specific version
export async function DELETE(request: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const result = IdQuerySchema.safeParse({ id: searchParams.get("id") })
  if (!result.success) {
    return NextResponse.json({ error: "Validation failed", issues: result.error.issues }, { status: 400 })
  }

  const { id } = result.data

  // Look up the version we're about to delete so we know its parent
  const { rows: targetRows } = await pool.query(
    `SELECT parent_version_id FROM versions WHERE id = $1 AND user_id = $2`,
    [id, userId]
  )

  if (targetRows.length === 0) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 })
  }

  // parentOfDeleted = the grandparent from the children's perspective after deletion
  const parentOfDeleted = targetRows[0].parent_version_id

  // ── SPRINT 3 GOAL: Re-parent children before deleting ─────────
  // Before this fix: children of the deleted version would keep pointing to a
  // now-deleted row, becoming orphans and disappearing from the tree.
  //
  // Fix: move all direct children of the deleted version up to point at
  // the deleted version's parent (grandparent). If the deleted version was
  // a root (parentOfDeleted = null), children become new roots.
  await pool.query(
    `UPDATE versions SET parent_version_id = $1 WHERE parent_version_id = $2 AND user_id = $3`,
    [parentOfDeleted, id, userId]
  )

  // Now it's safe to delete — no children will be orphaned
  const { rowCount } = await pool.query(
    `DELETE FROM versions WHERE id = $1 AND user_id = $2`,
    [id, userId]
  )

  if (rowCount === 0) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 })
  }

  return NextResponse.json({ success: true }, { status: 200 })
}
