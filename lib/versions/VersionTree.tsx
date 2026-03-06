// ─────────────────────────────────────────────────────────────
// FILE: lib/versions/VersionTree.tsx
// SPRINT 3 — Git-Tree Version History
//
// GOAL: Show saved resume versions as a visual branching tree,
// like GitHub's commit graph. Users can click a dot to see
// details and restore or delete that version.
//
// HOW: Takes a flat list of versions from the database and:
//   1. buildTree() — organizes them into a parent-child tree
//      by following parent_version_id links
//   2. assignCol/assignRows — calculates where each dot goes
//      (column = depth, row = vertical position)
//   3. SVG rendering — draws dots and bezier curves
//   4. Click handler — shows a detail card for the selected dot
// ─────────────────────────────────────────────────────────────

"use client"

import { useState } from "react"
import { formatDateTime } from "@/lib/utils"
import type { Version } from "@/lib/types"

interface VersionTreeProps {
  versions: Version[]
  onDelete: (id: string, name: string) => void
  onRestore: (id: string, name: string) => void
  deleting: string | null   // id of version currently being deleted (shows spinner)
  restoring: string | null  // id of version currently being restored
}

// Internal tree node — wraps a Version with tree position data
interface TreeNode {
  version: Version
  children: TreeNode[]
  row: number  // vertical position in the SVG
  col: number  // horizontal position (depth from root)
}

// ── SPRINT 3 GOAL: Build the tree from a flat list ────────────
// The database stores versions as a flat array with parent_version_id links.
// This function converts that into an actual parent→children tree structure.
//
// Example: [v1(root), v2(parent=v1), v3(parent=v1)]
// Becomes:  v1 → [v2, v3]   (v1 is the root, v2 and v3 branch from it)
function buildTree(versions: Version[]): TreeNode[] {
  // Sort by creation time so parents always come before children
  const sorted = [...versions].sort((a, b) =>
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  const map = new Map<string, TreeNode>()
  const roots: TreeNode[] = []

  // First pass: create a node for every version
  for (const version of sorted) {
    map.set(version.id, { version, children: [], row: 0, col: 0 })
  }

  // Second pass: wire up parent→child relationships
  for (const version of sorted) {
    const node = map.get(version.id)!
    if (version.parent_version_id && map.has(version.parent_version_id)) {
      // Has a valid parent → attach as a child
      map.get(version.parent_version_id)!.children.push(node)
    } else {
      // No parent (or parent was deleted) → treat as a root node
      roots.push(node)
    }
  }

  // ── SPRINT 3 GOAL: Assign column positions (depth) ───────────
  // Column = how many hops from the root. Root = col 0, its children = col 1, etc.
  // This determines horizontal position in the SVG.
  function assignCol(node: TreeNode, col: number) {
    node.col = col
    node.children.forEach(child => assignCol(child, col + 1))
  }

  // ── SPRINT 3 GOAL: Assign row positions (vertical order) ─────
  // Rows are assigned depth-first so branches don't overlap vertically.
  // The first child inherits the parent's row; additional children get new rows below.
  function assignRows(node: TreeNode, startRow: number): number {
    if (node.children.length === 0) {
      node.row = startRow
      return startRow + 1  // next available row
    }

    const firstChildRow = startRow
    let nextRow = assignRows(node.children[0], firstChildRow)
    node.row = firstChildRow  // parent shares row with first child

    // Each additional child gets rows below all previous children
    for (let i = 1; i < node.children.length; i++) {
      nextRow = assignRows(node.children[i], nextRow)
    }
    return nextRow
  }

  let currentRow = 0
  for (const root of roots) {
    assignCol(root, 0)
    currentRow = assignRows(root, currentRow)
  }

  return roots
}

// Flattens the tree back into a flat array for easy iteration
function flattenNodes(roots: TreeNode[]): TreeNode[] {
  const result: TreeNode[] = []
  function walk(node: TreeNode) {
    result.push(node)
    node.children.forEach(walk)
  }
  roots.forEach(walk)
  return result
}

// ── SVG layout constants ──────────────────────────────────────
const COL_WIDTH = 120   // horizontal pixels between columns
const ROW_HEIGHT = 60   // vertical pixels between rows
const DOT_R = 8         // radius of each version dot
const PADDING_LEFT = 60 // left margin in SVG
const PADDING_TOP = 20  // top margin in SVG

// Different colors for different branches — cycling through if there are many
const BRANCH_COLORS = [
  "var(--accent)",  // warm orange for the first/main branch
  "#6366f1",        // indigo
  "#059669",        // green
  "#d97706",        // amber
]

function getBranchColor(row: number) {
  return BRANCH_COLORS[row % BRANCH_COLORS.length]
}

export function VersionTree({ versions, onDelete, onRestore, deleting, restoring }: VersionTreeProps) {
  // hoveredId = which dot the mouse is over (shows glow)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  // selectedId = which dot was clicked (shows detail card below)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  if (versions.length === 0) {
    return <p style={{ color: "var(--ink-fade)", fontSize: "0.9rem" }}>No versions in this group.</p>
  }

  // Build the tree and flatten it for rendering
  const roots = buildTree(versions)
  const nodes = flattenNodes(roots)

  // Build a map for quick version lookup (used to show parent name in detail card)
  const versionMap = new Map<string, Version>()
  for (const node of nodes) {
    versionMap.set(node.version.id, node.version)
  }

  // Calculate SVG dimensions based on how many rows/cols we need
  const maxCol = Math.max(...nodes.map(n => n.col))
  const maxRow = Math.max(...nodes.map(n => n.row))
  const svgWidth = PADDING_LEFT * 2 + (maxCol + 1) * COL_WIDTH
  const svgHeight = PADDING_TOP * 2 + (maxRow + 1) * ROW_HEIGHT

  // Convert tree position (col, row) to SVG pixel coordinates
  function nodeX(col: number) { return PADDING_LEFT + col * COL_WIDTH }
  function nodeY(row: number) { return PADDING_TOP + row * ROW_HEIGHT }

  const selectedNode = selectedId ? nodes.find(n => n.version.id === selectedId) : null
  const hoveredNode = hoveredId ? nodes.find(n => n.version.id === hoveredId) : null
  const activeNode = selectedNode || hoveredNode  // detail card shows for either

  return (
    <div>
      {/* ── SPRINT 3 GOAL: The SVG tree graph ──────────────────── */}
      <div style={{ overflowX: "auto", padding: "8px 0" }}>
        <svg width={svgWidth} height={svgHeight} style={{ display: "block" }}>

          {/* Draw connecting lines from each parent to each child */}
          {nodes.map(node =>
            node.children.map(child => {
              const x1 = nodeX(node.col), y1 = nodeY(node.row)
              const x2 = nodeX(child.col), y2 = nodeY(child.row)
              const color = getBranchColor(child.row)

              // Straight line if same row, bezier curve if different rows (branching)
              const path = y1 === y2
                ? `M ${x1} ${y1} L ${x2} ${y2}`
                : `M ${x1} ${y1} C ${x1 + COL_WIDTH * 0.5} ${y1}, ${x2 - COL_WIDTH * 0.5} ${y2}, ${x2} ${y2}`

              return (
                <path
                  key={`${node.version.id}-${child.version.id}`}
                  d={path}
                  stroke={color}
                  strokeWidth={2}
                  fill="none"
                />
              )
            })
          )}

          {/* Draw each version as a clickable dot with a label below it */}
          {nodes.map(node => {
            const x = nodeX(node.col), y = nodeY(node.row)
            const color = getBranchColor(node.row)
            const isActive = hoveredId === node.version.id || selectedId === node.version.id
            const displayName = node.version.name || "Untitled"

            return (
              <g
                key={node.version.id}
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHoveredId(node.version.id)}
                onMouseLeave={() => setHoveredId(null)}
                // Click toggles selection — clicking the same dot again deselects it
                onClick={() => setSelectedId(selectedId === node.version.id ? null : node.version.id)}
              >
                {/* Glow ring on hover/select */}
                {isActive && (
                  <circle cx={x} cy={y} r={DOT_R + 5} fill={color} opacity={0.2} />
                )}
                {/* The dot itself — filled when active, white center otherwise */}
                <circle
                  cx={x} cy={y} r={DOT_R}
                  fill={isActive ? color : "white"}
                  stroke={color} strokeWidth={2.5}
                />
                {/* Version name label below the dot */}
                <text
                  x={x} y={y + DOT_R + 14}
                  textAnchor="middle" fontSize={11}
                  fill={isActive ? color : "var(--ink-fade)"}
                  fontWeight={isActive ? "600" : "400"}
                  style={{ fontFamily: "var(--font-sans, sans-serif)", userSelect: "none" }}
                >
                  {displayName}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {/* ── SPRINT 3 GOAL: Detail card for clicked/hovered version ─ */}
      {activeNode && (() => {
        const displayName = activeNode.version.name || "Untitled"
        // Look up parent version to show "Restored from: ..." if applicable
        const parentVersion = activeNode.version.parent_version_id
          ? versionMap.get(activeNode.version.parent_version_id)
          : null

        return (
          <div style={{
            marginTop: "8px", border: "1px solid var(--grid)",
            borderRadius: "12px", padding: "16px",
            background: "white", boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
          }}>
            <div style={{ marginBottom: "12px" }}>
              <p style={{ fontWeight: 600, color: "var(--ink)", fontSize: "0.95rem" }}>{displayName}</p>
              <p style={{ fontSize: "0.8rem", color: "var(--ink-fade)", marginTop: "2px" }}>
                {formatDateTime(activeNode.version.created_at)}
              </p>
              {/* Shows which version this was branched from */}
              {parentVersion && (
                <p style={{ fontSize: "0.75rem", color: "var(--ink-light)", marginTop: "4px" }}>
                  ↩ Restored from: {parentVersion.name || "Untitled"}
                </p>
              )}
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => onRestore(activeNode.version.id, displayName)}
                disabled={restoring === activeNode.version.id}
                className="card-action-edit flex-1"
              >
                {restoring === activeNode.version.id ? "Restoring..." : "Restore"}
              </button>
              <button
                onClick={() => onDelete(activeNode.version.id, displayName)}
                disabled={deleting === activeNode.version.id}
                className="card-action-delete flex-1"
              >
                {deleting === activeNode.version.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        )
      })()}

      {/* Hint text when nothing is selected */}
      {!activeNode && (
        <p style={{ fontSize: "0.8rem", color: "var(--ink-light)", textAlign: "center", marginTop: "8px" }}>
          Click or hover a dot to see version details
        </p>
      )}
    </div>
  )
}
