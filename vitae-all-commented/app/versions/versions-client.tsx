// ─────────────────────────────────────────────────────────────
// FILE: app/versions/versions-client.tsx
// PURPOSE: The Version History page.
//          Shows all saved resume versions, grouped by resume name.
//          Users can expand/collapse groups, switch between List and Tree views,
//          delete versions, and restore a version (loads it back into the Resume Builder).
// ─────────────────────────────────────────────────────────────

"use client"

// useState/useEffect: React hooks for state and side effects
import { useState, useEffect } from "react"

// Link: navigation without page reload
import Link from "next/link"

// useRouter: programmatic navigation (redirect to a URL from code)
import { useRouter } from "next/navigation"

// PageHeader: reusable header component with title + action buttons
import { PageHeader } from "@/lib/components/PageHeader"

// Spinner: loading animation
import { Spinner } from "@/lib/components/Spinner"

// VersionCard: shows a single version in the List view
import { VersionCard } from "@/lib/versions/VersionCard"

// VersionTree: shows versions as a git-tree graph (Tree view)
import { VersionTree } from "@/lib/versions/VersionTree"

// RestoreConfirmModal: confirmation popup before restoring a version
import { RestoreConfirmModal } from "@/lib/versions/RestoreConfirmModal"

// toast: for pop-up notification messages
import toast from "react-hot-toast"

// ChevronRight/ChevronDown: arrow icons from lucide-react
import { ChevronRight, ChevronDown } from "lucide-react"

// TypeScript types
import type { Version, VersionGroup } from "@/lib/types"

// ── PROPS ─────────────────────────────────────────────────────────────────
interface VersionsClientProps {
  userName: string
  userId: string
}

export default function VersionsClient({ userName }: VersionsClientProps) {

  // useRouter gives us a function to navigate programmatically (e.g. after restoring)
  const router = useRouter()

  // groups: all resume version groups fetched from the server
  const [groups, setGroups] = useState<VersionGroup[]>([])

  // loading: true while fetching versions from the server
  const [loading, setLoading] = useState(true)

  // deleting: ID of the version currently being deleted (shows "Deleting..." state)
  const [deleting, setDeleting] = useState<string | null>(null)

  // restoring: ID of the version currently being restored
  const [restoring, setRestoring] = useState<string | null>(null)

  // confirmRestore: if set, shows the RestoreConfirmModal for this version
  const [confirmRestore, setConfirmRestore] = useState<{ id: string; name: string } | null>(null)

  // expandedGroups: a Set of group IDs that are currently expanded (showing their versions)
  // A Set is like an array but each value can only appear once — perfect for tracking open/closed states
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  // treeView: true = show tree graph. false = show timeline list.
  const [treeView, setTreeView] = useState(false)

  // Fetch versions when the page loads
  // useEffect with [] runs once on mount
  useEffect(() => {
    fetchVersions()
  }, [])

  // ── fetchVersions ─────────────────────────────────────────────────────
  // Loads all resume version groups from the server
  const fetchVersions = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/versions")
      if (!response.ok) {
        throw new Error("Failed to fetch versions")
      }
      const data: VersionGroup[] = await response.json()
      setGroups(data)
      // Auto-expand ALL groups by default so the user immediately sees their versions
      // .map(g => g.resume_group_id): extract just the IDs
      // new Set(...): create a Set from those IDs
      setExpandedGroups(new Set(data.map(g => g.resume_group_id)))
    } catch (error) {
      console.error("Error fetching versions:", error)
      toast.error("Failed to load saved resumes")
    } finally {
      setLoading(false)
    }
  }

  // ── toggleGroup ────────────────────────────────────────────────────────
  // Expand or collapse a resume group (show/hide its versions)
  const toggleGroup = (groupId: string) => {
    // setState with a function: "prev" is the current Set
    setExpandedGroups(prev => {
      // Create a copy of the Set (we shouldn't mutate state directly)
      const next = new Set(prev)
      if (next.has(groupId)) {
        next.delete(groupId)   // was open → close it
      } else {
        next.add(groupId)      // was closed → open it
      }
      return next
    })
  }

  // ── handleDelete ───────────────────────────────────────────────────────
  // Delete a specific version after showing a browser confirm dialog
  const handleDelete = async (id: string, name: string) => {
    // confirm() shows a browser dialog with OK/Cancel buttons
    // If user clicks Cancel, stop here
    if (!confirm(`Delete "${name}"? This action cannot be undone.`)) {
      return
    }

    setDeleting(id)  // show "Deleting..." state on this version's card
    try {
      const response = await fetch(`/api/versions?id=${id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete version")
      }

      // Refresh the versions list to show the updated tree
      await fetchVersions()
      toast.success(`"${name}" deleted successfully`)
    } catch (error) {
      console.error("Error deleting version:", error)
      toast.error("Failed to delete resume")
    } finally {
      setDeleting(null)  // clear the deleting state
    }
  }

  // ── handleRestoreClick ─────────────────────────────────────────────────
  // Called when user clicks "Restore" on a version.
  // Instead of restoring immediately, shows the confirmation modal first.
  const handleRestoreClick = (id: string, name: string) => {
    setConfirmRestore({ id, name })  // open the modal
  }

  // ── handleRestoreConfirm ───────────────────────────────────────────────
  // Called when user confirms restoration in the modal.
  // Calls the restore API, then redirects to the Resume Builder with that version loaded.
  const handleRestoreConfirm = async () => {
    if (!confirmRestore) return

    const { id, name } = confirmRestore
    setConfirmRestore(null)   // close the modal
    setRestoring(id)          // show "Restoring..." state

    try {
      // Call the restore API endpoint which replaces working state with this version's snapshot
      const response = await fetch(`/api/versions/${id}/restore`, {
        method: "POST",
      })

      if (!response.ok) {
        throw new Error("Failed to restore version")
      }

      const data = await response.json()
      const savedAt = new Date().toISOString()

      // Redirect to Resume Builder with query parameters so it knows:
      // - which version was restored (shown in the preview header)
      // - the parent version ID (so future saves branch correctly)
      // encodeURIComponent: escapes special characters for safe URL inclusion
      router.push(
        `/resume?version=${encodeURIComponent(name)}&savedAt=${encodeURIComponent(savedAt)}&parentVersionId=${encodeURIComponent(data.version_id)}`
      )
      toast.success(`"${name}" restored successfully`)
    } catch (error) {
      console.error("Error restoring version:", error)
      toast.error("Failed to restore version")
      setRestoring(null)  // clear restoring state on failure
    }
  }

  // ── LOADING STATE ─────────────────────────────────────────────────────
  // Show a spinner while the initial data is loading
  if (loading) {
    return (
      <div className="page-container">
        <div className="page-bg-gradient"></div>
        <div className="relative z-10 pt-32 pb-16 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <Spinner size={40} />
              <p style={{ color: "var(--ink-light)" }}>Loading your saved resumes...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── MAIN RENDER ───────────────────────────────────────────────────────
  return (
    <div className="page-container">
      <div className="page-bg-gradient"></div>
      <div className="page-accent-light"></div>

      <div className="relative z-10 pt-32 pb-16 px-4">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* ── PAGE HEADER ──────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
            <PageHeader
              title="Version History"
              subtitle="Manage your saved resume versions"
              actions={
                <div className="flex items-center gap-3">
                  {/* LIST / TREE TOGGLE BUTTONS */}
                  <div className="flex gap-1">
                    {/* List button: active (accent color) when treeView is false */}
                    <button
                      onClick={() => setTreeView(false)}
                      className="px-3 py-2.5 rounded"
                      style={{
                        background: !treeView ? "var(--accent)" : "var(--grid)",
                        color: !treeView ? "white" : "var(--ink-fade)"
                      }}
                    >
                      List
                    </button>
                    {/* Tree button: active when treeView is true */}
                    <button
                      onClick={() => setTreeView(true)}
                      className="px-3 py-2.5 rounded"
                      style={{
                        background: treeView ? "var(--accent)" : "var(--grid)",
                        color: treeView ? "white" : "var(--ink-fade)"
                      }}
                    >
                      Tree
                    </button>
                  </div>
                  {/* Link to Resume Builder */}
                  <Link href="/resume">
                    <button className="btn-secondary rounded-lg flex items-center gap-2">
                      Resume Builder
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </Link>
                </div>
              }
            />
          </div>

          {/* ── EMPTY STATE ──────────────────────────────────────────── */}
          {groups.length === 0 ? (
            <div className="bg-white rounded-2xl border p-12 text-center shadow-sm" style={{ borderColor: "var(--grid)" }}>
              <p style={{ color: "var(--ink-fade)", fontSize: "1.125rem", marginBottom: "1rem" }}>
                No saved resumes yet. Create one from the Resume Builder!
              </p>
              <Link href="/resume">
                <button className="btn-primary">
                  Go to Resume Builder
                </button>
              </Link>
            </div>
          ) : (
            /* ── GROUPED VERSIONS LIST ────────────────────────────── */
            <div className="flex flex-col gap-4 max-w-2xl mx-auto">
              {/* Render one card per resume group */}
              {groups.map((group) => (
                <div
                  key={group.resume_group_id}
                  className="bg-white rounded-2xl border shadow-sm overflow-hidden"
                  style={{ borderColor: "var(--grid)" }}
                >
                  {/* GROUP HEADER — clicking it expands/collapses the versions */}
                  <button
                    onClick={() => toggleGroup(group.resume_group_id)}
                    className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      {/* Chevron arrow: rotated -90° when collapsed, normal when expanded */}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${expandedGroups.has(group.resume_group_id) ? "" : "-rotate-90"}`}
                        style={{ color: "var(--ink-fade)" }}
                      />
                      <div>
                        {/* Resume group name */}
                        <h2
                          className="text-lg font-semibold"
                          style={{ color: "var(--ink)", fontFamily: "var(--font-serif)" }}
                        >
                          {group.group_name}
                        </h2>
                        {/* Version count */}
                        <p className="text-sm" style={{ color: "var(--ink-fade)" }}>
                          {group.versions.length} version{group.versions.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                  </button>

                  {/* VERSION LIST — only shown when group is expanded */}
                  {expandedGroups.has(group.resume_group_id) && (
                    <div
                      className="flex flex-col gap-2 px-5 pb-5"
                      style={{ borderTop: "1px solid var(--grid)" }}
                    >
                      {/* CONDITIONAL: show VersionTree or list of VersionCards */}
                      {treeView ? (
                        // TREE VIEW: SVG dot graph
                        <VersionTree
                          versions={group.versions}
                          onDelete={handleDelete}
                          onRestore={handleRestoreClick}
                          deleting={deleting}
                          restoring={restoring}
                        />
                      ) : (
                        // LIST VIEW: vertical timeline with dots and lines
                        group.versions.map((version, index) => (
                          <div key={version.id} className="flex items-stretch gap-3">
                            {/* Timeline indicator: dot + vertical connecting line */}
                            <div className="flex flex-col items-center pt-4" style={{ width: "20px" }}>
                              {/* Dot: accent color for most recent version, gray for others */}
                              <div
                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{
                                  backgroundColor: index === 0 ? "var(--accent)" : "var(--grid)",
                                }}
                              />
                              {/* Vertical line connecting dots — not shown for last item */}
                              {index < group.versions.length - 1 && (
                                <div className="flex-1 w-px mt-1" style={{ backgroundColor: "var(--grid)" }} />
                              )}
                            </div>
                            {/* The actual version card */}
                            <div className="flex-1 pt-2">
                              <VersionCard
                                version={version}
                                onDelete={handleDelete}
                                isDeleting={deleting === version.id}
                                onRestore={handleRestoreClick}
                                isRestoring={restoring === version.id}
                              />
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RESTORE CONFIRMATION MODAL */}
      {/* isOpen: only show when confirmRestore is set (not null) */}
      <RestoreConfirmModal
        isOpen={confirmRestore !== null}
        onClose={() => setConfirmRestore(null)}
        onConfirm={handleRestoreConfirm}
        // ?? "": if versionName is undefined, use empty string instead
        versionName={confirmRestore?.name ?? ""}
      />
    </div>
  )
}
