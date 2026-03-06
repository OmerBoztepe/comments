// ─────────────────────────────────────────────────────────────
// FILE: app/api/versions/route.ts
// PURPOSE: The backend API for resume versions.
//          This file handles three HTTP requests:
//          - GET  /api/versions        → fetch all saved versions for the user
//          - POST /api/versions        → save a new version snapshot
//          - DELETE /api/versions?id=X → delete a specific version
//
//          This is a Next.js "Route Handler" — a server-side function
//          that runs when the browser calls this URL.
// ─────────────────────────────────────────────────────────────

// auth: Clerk function to get the currently logged-in user's ID
import { auth } from "@clerk/nextjs/server"

// NextRequest: represents the incoming HTTP request
// NextResponse: used to build and send back responses
import { NextRequest, NextResponse } from "next/server"

// pool: the PostgreSQL database connection
// ensureUserWithDefaults: creates the user's default data if they don't exist yet
import { pool, ensureUserWithDefaults } from "@/lib/db"

// Validation schemas (built with Zod):
// IdQuerySchema: validates that a URL query param "id" is a valid UUID
// SaveVersionSchema: validates the body of a POST request
// VersionsArraySchema: validates the database results before returning them
import { IdQuerySchema, SaveVersionSchema, VersionsArraySchema } from "@/lib/schemas"

// VersionGroup: TypeScript type for a named group of versions (one resume = one group)
import type { VersionGroup } from "@/lib/types"

// ── GET /api/versions ─────────────────────────────────────────────────────
// Returns all saved resume versions for the logged-in user,
// organized into groups by resume name.
export async function GET() {
  // Check that the user is logged in. If not, return 401 Unauthorized.
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Query the database: get all versions for this user, newest first
  const { rows } = await pool.query(
    `SELECT id, user_id, resume_group_id, parent_version_id, group_name, name, snapshot, created_at 
     FROM versions 
     WHERE user_id = $1 
     ORDER BY created_at DESC`,
    [userId]  // $1 is a placeholder — PostgreSQL fills it with userId to prevent SQL injection
  )

  // Validate the database results against our schema.
  // safeParse: returns { success: true, data } or { success: false, error }
  const result = VersionsArraySchema.safeParse(rows)
  if (!result.success) {
    // Database returned data in an unexpected format — return a server error
    return NextResponse.json(
      { error: "Data validation failed", issues: result.error.issues },
      { status: 500 }
    )
  }

  // Group the versions by resume_group_id.
  // A Map lets us accumulate versions under the same group efficiently.
  // Key = group ID, Value = { group info + array of versions }
  const groupMap = new Map<string, VersionGroup>()
  for (const version of result.data) {
    const groupId = version.resume_group_id
    if (!groupMap.has(groupId)) {
      // First time we see this group — create a new entry
      groupMap.set(groupId, {
        resume_group_id: groupId,
        group_name: version.group_name,
        versions: [],
      })
    }
    // Add this version to the group
    // toISOString(): ensure created_at is always a string (not a Date object)
    groupMap.get(groupId)!.versions.push({
      ...version,
      created_at: typeof version.created_at === 'string' ? version.created_at : version.created_at.toISOString(),
    })
  }

  // Convert the Map to a plain array for the JSON response
  const groups = Array.from(groupMap.values())
  return NextResponse.json(groups, { status: 200 })
}

// ── POST /api/versions ────────────────────────────────────────────────────
// Saves a snapshot of the current working state as a new named version.
// Like pressing "Commit" in git — creates a permanent save point.
export async function POST(request: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Make sure the user has default database records (working state, etc.)
  await ensureUserWithDefaults(userId)

  // Parse and validate the request body
  const body = await request.json()
  const result = SaveVersionSchema.safeParse(body)
  if (!result.success) {
    // Body doesn't match expected format — return 400 Bad Request with details
    return NextResponse.json(
      { error: "Validation failed", issues: result.error.issues },
      { status: 400 }
    )
  }

  // group_name: the resume name (e.g. "Software Engineer Resume")
  // name: the version note (e.g. "Updated skills section")
  // parent_version_id: which version this branches from (null if first version)
  const { group_name, name, parent_version_id } = result.data

  // These will be determined below
  let resume_group_id: string | null = null
  let resolved_group_name: string = group_name || ''

  if (parent_version_id) {
    // If saving a new version of an EXISTING resume:
    // look up the parent version to inherit its group ID and group name.
    // This ensures the new version is added to the same resume group.
    const { rows: parentRows } = await pool.query(
      `SELECT resume_group_id, group_name FROM versions WHERE id = $1 AND user_id = $2`,
      [parent_version_id, userId]
    )

    if (parentRows.length > 0) {
      resume_group_id = parentRows[0].resume_group_id      // same group as parent
      resolved_group_name = parentRows[0].group_name        // same name as parent
    }
  }

  // Validation: if this is a NEW resume (no parent found), group_name is required
  if (!resume_group_id && !group_name) {
    return NextResponse.json(
      { error: "Resume name is required for new resumes" },
      { status: 400 }
    )
  }

  // Check for name conflicts: two resumes can't have the same name
  if (!resume_group_id) {
    const { rows: existingRows } = await pool.query(
      `SELECT DISTINCT resume_group_id FROM versions WHERE user_id = $1 AND group_name = $2`,
      [userId, resolved_group_name]
    )

    if (existingRows.length > 0) {
      // Name already taken — return 409 Conflict
      return NextResponse.json(
        { error: "A resume with this name already exists. Please choose a different name." },
        { status: 409 }
      )
    }
  }

  // Fetch the user's current working state from the database.
  // This is what gets "snapshotted" and stored as the version.
  let { rows } = await pool.query(
    `SELECT state, updated_at FROM working_state WHERE user_id = $1`,
    [userId]
  )

  if (rows.length === 0)
    return NextResponse.json({ error: "Working state not found" }, { status: 404 })

  const state = rows[0].state          // the JSON snapshot of selected items + overrides
  const updated_at = rows[0].updated_at // when the working state was last modified

  // Insert the new version into the database.
  // Two slightly different SQL queries depending on whether we have a group ID already.
  if (resume_group_id) {
    // Adding to existing group: include the resume_group_id
    ;({ rows } = await pool.query(
      `INSERT INTO versions (user_id, resume_group_id, parent_version_id, group_name, name, snapshot, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
       RETURNING id, user_id, resume_group_id, parent_version_id, group_name, name, snapshot, created_at`,
      [userId, resume_group_id, parent_version_id, resolved_group_name, name, state, updated_at]
    ))
  } else {
    // New group: omit resume_group_id (PostgreSQL auto-generates it via a trigger or default)
    ;({ rows } = await pool.query(
      `INSERT INTO versions (user_id, parent_version_id, group_name, name, snapshot, created_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6)
       RETURNING id, user_id, resume_group_id, parent_version_id, group_name, name, snapshot, created_at`,
      [userId, parent_version_id || null, resolved_group_name, name, state, updated_at]
    ))
  }

  // Return the newly created version — status 201 = "Created"
  return NextResponse.json(rows[0], { status: 201 })
}

// ── DELETE /api/versions?id=<uuid> ────────────────────────────────────────
// Deletes a specific version.
// IMPORTANT: if the deleted version has children (versions branched from it),
// those children get re-parented to the deleted version's own parent.
// This prevents orphaned nodes in the tree.
export async function DELETE(request: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Extract the "id" from the URL query string: /api/versions?id=abc-123
  const { searchParams } = new URL(request.url)
  const result = IdQuerySchema.safeParse({ id: searchParams.get("id") })
  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: result.error.issues },
      { status: 400 }
    )
  }

  const { id } = result.data

  // Find the version to be deleted — we need its parent_version_id for re-parenting
  const { rows: targetRows } = await pool.query(
    `SELECT parent_version_id FROM versions WHERE id = $1 AND user_id = $2`,
    [id, userId]
  )

  if (targetRows.length === 0) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 })
  }

  // parentOfDeleted: the parent of the version being deleted.
  // All children of the deleted version will become children of THIS version instead.
  const parentOfDeleted = targetRows[0].parent_version_id

  // Re-parent: update all children of the deleted version to point to its parent instead.
  // This keeps the tree connected instead of leaving orphaned nodes.
  // "UPDATE ... SET parent_version_id = $1 WHERE parent_version_id = $2"
  // means: "for all versions that had the deleted version as parent, give them its grandparent"
  await pool.query(
    `UPDATE versions SET parent_version_id = $1 WHERE parent_version_id = $2 AND user_id = $3`,
    [parentOfDeleted, id, userId]
  )

  // Now delete the version itself
  const { rowCount } = await pool.query(
    `DELETE FROM versions WHERE id = $1 AND user_id = $2`,
    [id, userId]
  )

  // rowCount = 0 means nothing was deleted (maybe it was already deleted)
  if (rowCount === 0) {
    return NextResponse.json({ error: "Version not found" }, { status: 404 })
  }

  // Success — status 200 with a confirmation object
  return NextResponse.json({ success: true }, { status: 200 })
}
