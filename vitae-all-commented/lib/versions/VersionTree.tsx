// ─────────────────────────────────────────────────────────────
// FILE: lib/versions/VersionTree.tsx
// PURPOSE: Renders a visual git-tree graph of resume versions.
//          Shows versions as dots (circles) connected by lines.
//          If a version was "restored from" a previous one, it branches off
//          like a tree branch. Clicking or hovering a dot shows version details.
// ─────────────────────────────────────────────────────────────

// "use client": needs browser features (hover/click state)
"use client"

// useState: track which dot the user hovered or clicked
import { useState } from "react"

// formatDateTime: helper function from utils that formats a timestamp like "Jan 20, 2024"
import { formatDateTime } from "@/lib/utils"

// Version: the TypeScript type for a saved resume version
import type { Version } from "@/lib/types"

// ── PROPS ─────────────────────────────────────────────────────────────────
// What VersionTree needs from the parent component (versions-client.tsx)
interface VersionTreeProps {
  versions: Version[]                               // list of all versions in this group
  onDelete: (id: string, name: string) => void     // called when Delete is clicked on a version
  onRestore: (id: string, name: string) => void    // called when Restore is clicked
  deleting: string | null                           // ID of version currently being deleted (for spinner)
  restoring: string | null                          // ID of version currently being restored
}

// ── TREENODE ──────────────────────────────────────────────────────────────
// The internal data structure used to build the tree.
// Each TreeNode wraps a Version and adds tree-position info.
interface TreeNode {
  version: Version       // the actual version data
  children: TreeNode[]   // versions that were branched off from this one
  row: number            // vertical position in the SVG (0 = top, 1 = next row, etc.)
  col: number            // horizontal position in the SVG (0 = leftmost dot)
}

// ── buildTree ─────────────────────────────────────────────────────────────
// Converts a flat list of versions into a tree structure.
// Uses parent_version_id to know which version each node branched from.
function buildTree(versions: Version[]): TreeNode[] {

  // Sort versions by creation time (oldest first) so the tree flows left to right
  const sorted = [...versions].sort((a, b) =>
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  // A Map is like a dictionary. Here: version ID → its TreeNode
  const map = new Map<string, TreeNode>()
  // roots: versions that have no parent (the first version of each branch)
  const roots: TreeNode[] = []

  // First pass: create a TreeNode for every version (no children yet)
  for (const version of sorted) {
    map.set(version.id, { version, children: [], row: 0, col: 0 })
  }

  // Second pass: wire up parent → child relationships
  for (const version of sorted) {
    const node = map.get(version.id)!  // "!" means we're sure this exists (we just added it)
    if (version.parent_version_id && map.has(version.parent_version_id)) {
      // This version has a parent → add it as a child of the parent node
      map.get(version.parent_version_id)!.children.push(node)
    } else {
      // No parent (or parent not in this group) → it's a root
      roots.push(node)
    }
  }

  // Assign column (horizontal position) recursively.
  // Root = col 0, its children = col 1, grandchildren = col 2, etc.
  function assignCol(node: TreeNode, col: number) {
    node.col = col
    // Recurse into all children, each one column deeper
    node.children.forEach(child => assignCol(child, col + 1))
  }

  // Assign row (vertical position) recursively.
  // The first child takes the parent's row. Additional children get new rows below.
  // Returns the next available row number.
  function assignRows(node: TreeNode, startRow: number): number {
    if (node.children.length === 0) {
      // Leaf node (no children): take startRow and advance by 1
      node.row = startRow
      return startRow + 1
    }

    // Parent takes the same row as its first child
    const firstChildRow = startRow
    let nextRow = assignRows(node.children[0], firstChildRow)
    node.row = firstChildRow

    // Additional children get rows below the first child's subtree
    for (let i = 1; i < node.children.length; i++) {
      nextRow = assignRows(node.children[i], nextRow)
    }
    return nextRow
  }

  // Assign positions for every root and its subtree
  let currentRow = 0
  for (const root of roots) {
    assignCol(root, 0)
    currentRow = assignRows(root, currentRow)
  }

  return roots
}

// ── flattenNodes ──────────────────────────────────────────────────────────
// Converts the tree back to a flat array by visiting every node.
// We need this to easily iterate over all nodes when drawing the SVG.
function flattenNodes(roots: TreeNode[]): TreeNode[] {
  const result: TreeNode[] = []
  // walk() visits a node and then recursively visits all its children
  function walk(node: TreeNode) {
    result.push(node)
    node.children.forEach(walk)
  }
  roots.forEach(walk)
  return result
}

// ── SVG LAYOUT CONSTANTS ──────────────────────────────────────────────────
const COL_WIDTH = 120    // horizontal pixels between version dots
const ROW_HEIGHT = 60    // vertical pixels between rows (branches)
const DOT_R = 8          // radius of each version dot in pixels
const PADDING_LEFT = 60  // left padding inside the SVG
const PADDING_TOP = 20   // top padding inside the SVG

// Colors for different branch rows.
// Row 0 (main chain) = accent color. Row 1 = indigo. Row 2 = green. Row 3 = amber.
// % BRANCH_COLORS.length cycles back if there are more than 4 rows.
const BRANCH_COLORS = [
  "var(--accent)",  // CSS variable from globals.css — the site's accent color
  "#6366f1",        // indigo
  "#059669",        // emerald green
  "#d97706",        // amber
]

// Given a row number, return the color for that row
function getBranchColor(row: number) {
  return BRANCH_COLORS[row % BRANCH_COLORS.length]
}

// ── THE COMPONENT ─────────────────────────────────────────────────────────
export function VersionTree({ versions, onDelete, onRestore, deleting, restoring }: VersionTreeProps) {

  // hoveredId: ID of the dot the user is currently hovering over (for glow effect)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  // selectedId: ID of the dot the user last clicked (keeps detail card open)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Empty state: if no versions, show a message instead of the tree
  if (versions.length === 0) {
    return <p style={{ color: "var(--ink-fade)", fontSize: "0.9rem" }}>No versions in this group.</p>
  }

  // Build the tree data structure and get a flat list of all nodes
  const roots = buildTree(versions)
  const nodes = flattenNodes(roots)

  // Build a quick-lookup map: version ID → Version object
  // Used to find a version's parent by its parent_version_id
  const versionMap = new Map<string, Version>()
  for (const node of nodes) {
    versionMap.set(node.version.id, node.version)
  }

  // Calculate SVG dimensions based on how many columns and rows we have
  const maxCol = Math.max(...nodes.map(n => n.col))
  const maxRow = Math.max(...nodes.map(n => n.row))
  const svgWidth = PADDING_LEFT * 2 + (maxCol + 1) * COL_WIDTH
  const svgHeight = PADDING_TOP * 2 + (maxRow + 1) * ROW_HEIGHT

  // Convert a node's col/row to actual pixel coordinates in the SVG
  function nodeX(col: number) { return PADDING_LEFT + col * COL_WIDTH }
  function nodeY(row: number) { return PADDING_TOP + row * ROW_HEIGHT }

  // The "active" node is whichever one is selected (click) or hovered.
  // Selected takes priority over hovered.
  const selectedNode = selectedId ? nodes.find(n => n.version.id === selectedId) : null
  const hoveredNode = hoveredId ? nodes.find(n => n.version.id === hoveredId) : null
  const activeNode = selectedNode || hoveredNode

  return (
    <div>
      {/* overflowX: "auto" adds a horizontal scrollbar if the tree is too wide */}
      <div style={{ overflowX: "auto", padding: "8px 0" }}>
        {/* SVG: Scalable Vector Graphics — a format for drawing shapes in the browser */}
        <svg
          width={svgWidth}
          height={svgHeight}
          style={{ display: "block" }}
        >
          {/* ── DRAW CONNECTING LINES between each node and its children ── */}
          {nodes.map(node =>
            node.children.map(child => {
              // Calculate start point (parent dot) and end point (child dot)
              const x1 = nodeX(node.col)
              const y1 = nodeY(node.row)
              const x2 = nodeX(child.col)
              const y2 = nodeY(child.row)
              // Use the child's row color for the line
              const color = getBranchColor(child.row)

              // Determine path shape:
              // If same row: straight horizontal line
              // If different row: curved S-shaped bezier curve
              const path = y1 === y2
                ? `M ${x1} ${y1} L ${x2} ${y2}`
                // M = move to start, C = cubic bezier curve with two control points
                : `M ${x1} ${y1} C ${x1 + COL_WIDTH * 0.5} ${y1}, ${x2 - COL_WIDTH * 0.5} ${y2}, ${x2} ${y2}`
              return (
                <path
                  key={`${node.version.id}-${child.version.id}`}
                  d={path}          // the path data string
                  stroke={color}    // line color
                  strokeWidth={2}   // line thickness
                  fill="none"       // lines are not filled (only strokes)
                />
              )
            })
          )}

          {/* ── DRAW EACH VERSION DOT ──────────────────────────────────── */}
          {nodes.map(node => {
            const x = nodeX(node.col)   // pixel X position
            const y = nodeY(node.row)   // pixel Y position
            const color = getBranchColor(node.row)
            // isActive: true if this dot is hovered OR selected
            const isActive = hoveredId === node.version.id || selectedId === node.version.id
            const displayName = node.version.name || "Untitled"

            // <g> is an SVG group — wraps the glow, dot, and label together
            return (
              <g
                key={node.version.id}
                style={{ cursor: "pointer" }}    // show hand cursor on hover
                onMouseEnter={() => setHoveredId(node.version.id)}   // start hovering
                onMouseLeave={() => setHoveredId(null)}              // stop hovering
                onClick={() => setSelectedId(
                  // Clicking a selected dot deselects it; clicking an unselected dot selects it
                  selectedId === node.version.id ? null : node.version.id
                )}
              >
                {/* GLOW: semi-transparent circle around active dots */}
                {isActive && (
                  <circle cx={x} cy={y} r={DOT_R + 5} fill={color} opacity={0.2} />
                )}

                {/* THE DOT: filled when active, white when inactive */}
                <circle
                  cx={x}
                  cy={y}
                  r={DOT_R}
                  fill={isActive ? color : "white"}    // filled color or white
                  stroke={color}                        // border is always the branch color
                  strokeWidth={2.5}
                />

                {/* LABEL: the version name below the dot */}
                <text
                  x={x}
                  y={y + DOT_R + 14}    // position below the dot
                  textAnchor="middle"    // center the text on the dot's X position
                  fontSize={11}
                  fill={isActive ? color : "var(--ink-fade)"}      // colored when active
                  fontWeight={isActive ? "600" : "400"}             // bold when active
                  style={{ fontFamily: "var(--font-sans, sans-serif)", userSelect: "none" }}
                >
                  {/* Truncate long names with "..." after 10 characters */}
                  {displayName.length > 10 ? displayName.slice(0, 10) + "..." : displayName}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {/* ── VERSION DETAIL CARD (shown when a dot is active) ──────────── */}
      {/* activeNode && (() => { ... })() is an "immediately invoked function" pattern.
          It lets us write multiple variable declarations inside JSX. */}
      {activeNode && (() => {
        const displayName = activeNode.version.name || "Untitled"

        // Look up the parent version to show "Restored from: ..."
        const parentVersion = activeNode.version.parent_version_id
          ? versionMap.get(activeNode.version.parent_version_id)
          : null
        const parentName = parentVersion?.name || "Untitled"

        return (
          <div style={{
            marginTop: "8px",
            border: "1px solid var(--grid)",
            borderRadius: "12px",
            padding: "16px",
            background: "white",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06)"
          }}>
            {/* Version name and date */}
            <div style={{ marginBottom: "12px" }}>
              <p style={{ fontWeight: 600, color: "var(--ink)", fontSize: "0.95rem" }}>
                {displayName}
              </p>
              <p style={{ fontSize: "0.8rem", color: "var(--ink-fade)", marginTop: "2px" }}>
                {formatDateTime(activeNode.version.created_at)}
              </p>
              {/* Only show "Restored from:" if this version has a parent */}
              {parentVersion && (
                <p style={{ fontSize: "0.75rem", color: "var(--ink-light)", marginTop: "4px" }}>
                  ↩ Restored from: {parentName}
                </p>
              )}
            </div>

            {/* Restore and Delete buttons */}
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => onRestore(activeNode.version.id, displayName)}
                // disabled while this specific version is being restored
                disabled={restoring === activeNode.version.id}
                className="card-action-edit flex-1"  // flex-1: take up equal width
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

      {/* Hint text when no dot is active */}
      {!activeNode && (
        <p style={{ fontSize: "0.8rem", color: "var(--ink-light)", textAlign: "center", marginTop: "8px" }}>
          Click or hover a dot to see version details
        </p>
      )}
    </div>
  )
}
