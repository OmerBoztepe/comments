// ─────────────────────────────────────────────────────────────
// FILE: __tests__/versions/tree-data.test.ts
// PURPOSE: Unit tests for the tree-building logic.
//          These tests check the buildTree() and flattenNodes() functions
//          directly, without rendering any React components.
//          Think of it as testing the math/logic engine, not the visual output.
// ─────────────────────────────────────────────────────────────

// Import the Version type for TypeScript checking
import type { Version } from "@/lib/types"

// ── COPY OF THE TREE-BUILDING CODE ───────────────────────────────────────
// These functions are copied directly from VersionTree.tsx so we can test them
// in isolation. (They're not exported from VersionTree.tsx, so we re-define them here.)

interface TreeNode {
    version: Version
    children: TreeNode[]
    row: number
    col: number
}

// buildTree: converts a flat list of versions into a tree structure.
// (Full explanation is in VersionTree.tsx)
function buildTree(versions: Version[]): TreeNode[] {
    const sorted = [...versions].sort((a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
    const map = new Map<string, TreeNode>()
    const roots: TreeNode[] = []
    for (const version of sorted) {
        map.set(version.id, { version, children: [], row: 0, col: 0 })
    }
    for (const version of sorted) {
        const node = map.get(version.id)!
        if (version.parent_version_id && map.has(version.parent_version_id)) {
            map.get(version.parent_version_id)!.children.push(node)
        } else {
            roots.push(node)
        }
    }
    function assignCol(node: TreeNode, col: number) {
        node.col = col
        node.children.forEach(child => assignCol(child, col + 1))
    }
    function assignRows(node: TreeNode, startRow: number): number {
        if (node.children.length === 0) { node.row = startRow; return startRow + 1 }
        const firstChildRow = startRow
        let nextRow = assignRows(node.children[0], firstChildRow)
        node.row = firstChildRow
        for (let i = 1; i < node.children.length; i++) {
            nextRow = assignRows(node.children[i], nextRow)
        }
        return nextRow
    }
    let currentRow = 0
    for (const root of roots) { assignCol(root, 0); currentRow = assignRows(root, currentRow) }
    return roots
}

// flattenNodes: converts tree back to a flat array.
// (Full explanation is in VersionTree.tsx)
function flattenNodes(roots: TreeNode[]): TreeNode[] {
    const result: TreeNode[] = []
    function walk(node: TreeNode) { result.push(node); node.children.forEach(walk) }
    roots.forEach(walk)
    return result
}

// ── HELPER ────────────────────────────────────────────────────────────────
// makeVersion: creates a fake Version object for testing.
// Takes just the fields we care about (id, parentId, createdAt) and fills in
// dummy values for everything else.
function makeVersion(id: string, parentId: string | null, createdAt: string): Version {
    return {
        id,
        user_id: "user-1",
        resume_group_id: "group-1",
        parent_version_id: parentId,
        group_name: "Test Resume",
        name: id,                           // use the id as the name (e.g. "v1", "v2")
        snapshot: { sections: [] },
        created_at: createdAt
    }
}

// ── TESTS ─────────────────────────────────────────────────────────────────
describe("buildTree", () => {

    // TEST 1: Linear chain positions
    it("builds a linear chain with correct column positions", () => {
        // A linear chain: v1 → v2 → v3 (each one is a child of the previous)
        const versions = [
            makeVersion("v1", null,  "2026-01-01T00:00:00Z"),   // root
            makeVersion("v2", "v1",  "2026-01-02T00:00:00Z"),   // child of v1
            makeVersion("v3", "v2",  "2026-01-03T00:00:00Z"),   // child of v2
        ]

        // Build the tree and flatten it to get all nodes in one array
        const nodes = flattenNodes(buildTree(versions))

        // v1 is the root → should be at column 0 (leftmost)
        expect(nodes.find(n => n.version.id === "v1")!.col).toBe(0)
        // v2 is one step deeper → column 1
        expect(nodes.find(n => n.version.id === "v2")!.col).toBe(1)
        // v3 is two steps deeper → column 2
        expect(nodes.find(n => n.version.id === "v3")!.col).toBe(2)
    })

    // TEST 2: Branch gets a different row
    it("places branched child on a different row from the main chain", () => {
        // v1 has TWO children: v2 and v3 (a branch)
        // v2 stays on the main row, v3 should be on a different row below
        const versions = [
            makeVersion("v1", null, "2026-01-01T00:00:00Z"),
            makeVersion("v2", "v1", "2026-01-02T00:00:00Z"),   // first child
            makeVersion("v3", "v1", "2026-01-03T00:00:00Z"),   // branched child
        ]

        const nodes = flattenNodes(buildTree(versions))

        // v2 and v3 should be on DIFFERENT rows (not the same row)
        // .not.toBe(): assert the two values are NOT equal
        expect(nodes.find(n => n.version.id === "v2")!.row).not.toBe(
            nodes.find(n => n.version.id === "v3")!.row
        )
    })

    // TEST 3: Unknown parent becomes a root
    it("treats a version with an unknown parent as a root", () => {
        // v2 claims its parent is "nonexistent" — a version we don't have.
        // The tree should treat v2 as a root (no parent to connect to).
        const roots = buildTree([makeVersion("v2", "nonexistent", "2026-01-02T00:00:00Z")])

        // Should return exactly one root
        expect(roots).toHaveLength(1)
        // That root should be v2
        expect(roots[0].version.id).toBe("v2")
    })
})
