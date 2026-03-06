// ─────────────────────────────────────────────────────────────
// FILE: lib/versions/SaveResumeModal.tsx
// PURPOSE: The popup modal that appears when the user clicks "Save Resume".
//          It lets the user either:
//            A) Save as a NEW resume (give it a name)
//            B) Save as a new VERSION of an EXISTING resume (choose from dropdown)
//          Also allows an optional "version note" (like a commit message).
// ─────────────────────────────────────────────────────────────

// "use client": needs browser features (forms, state, effects)
"use client"

// useState: local state for form fields
// FormEvent: TypeScript type for a form submission event
// useEffect: side effects (fetching groups when modal opens, preventing scroll)
import { useState, FormEvent, useEffect } from "react"

// Spinner: loading animation for while groups are loading
import { Spinner } from "@/lib/components/Spinner"

// VersionGroup: TypeScript type for a group of resume versions
import type { VersionGroup } from "@/lib/types"

// ── PROPS ─────────────────────────────────────────────────────────────────
type SaveResumeModalProps = {
  // onSave: called when the user submits the form.
  // Returns a promise that resolves to { success, error? }
  onSave: (
    groupName: string,          // the resume name (new or existing)
    versionNote: string,        // the optional version note
    parentVersionId: string | null,  // which version this branches from
  ) => Promise<{ success: boolean; error?: string }>
  onClose: () => void           // called when user clicks Cancel or backdrop
  saving: boolean               // true while save is in progress (shows spinner)
  defaultParentVersionId?: string | null  // pre-select the resume group if restoring
}

export function SaveResumeModal({ onSave, onClose, saving, defaultParentVersionId }: SaveResumeModalProps) {

  // error: validation error message to show inside the form
  const [error, setError] = useState<string | null>(null)

  // groups: list of existing resume groups fetched from the server
  const [groups, setGroups] = useState<VersionGroup[]>([])

  // loadingGroups: true while fetching the groups list from the server
  const [loadingGroups, setLoadingGroups] = useState(true)

  // selectedGroupId: which option is selected in the dropdown.
  // "new" is a special value meaning "create a brand new resume"
  const [selectedGroupId, setSelectedGroupId] = useState<string>("new")

  // resumeName: the text field for the new resume's name (only shown for "new")
  const [resumeName, setResumeName] = useState("")

  // versionNote: optional commit message for this version (e.g. "Updated skills")
  const [versionNote, setVersionNote] = useState("")

  // isNewResume: true when the user wants to create a new resume
  // (as opposed to adding a version to an existing one)
  const isNewResume = selectedGroupId === "new"

  // ── PREVENT BODY SCROLL WHILE MODAL IS OPEN ────────────────────────────
  // When the modal is visible, prevent the page behind it from scrolling
  useEffect(() => {
    // Save the original overflow value so we can restore it when modal closes
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'   // prevent background scroll
    // Cleanup function: runs when the modal is closed/unmounted
    return () => {
      document.body.style.overflow = originalOverflow  // restore scrolling
    }
  }, []) // [] = run once on mount, cleanup runs on unmount

  // ── FETCH EXISTING RESUME GROUPS ──────────────────────────────────────
  // When the modal opens, fetch the user's existing resumes so they can
  // choose which one to add a version to.
  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const response = await fetch("/api/versions")
        if (response.ok) {
          const data: VersionGroup[] = await response.json()
          setGroups(data)

          // If we were given a defaultParentVersionId (i.e. user is restoring a version),
          // automatically pre-select the group that contains that version.
          if (defaultParentVersionId) {
            // .find() searches the groups array for one that contains the parent version
            // g.versions.some(...) checks if any version in the group has the matching ID
            const matchingGroup = data.find(g =>
              g.versions.some(v => v.id === defaultParentVersionId)
            )
            if (matchingGroup) {
              setSelectedGroupId(matchingGroup.resume_group_id)
            }
          }
        }
      } catch {
        // If fetching fails, silently ignore it.
        // The user can still save as a new resume.
      } finally {
        setLoadingGroups(false)
      }
    }
    fetchGroups()
  }, [defaultParentVersionId]) // re-run if defaultParentVersionId changes

  // ── FORM SUBMISSION ────────────────────────────────────────────────────
  const handleSubmit = async (e: FormEvent) => {
    // e.preventDefault(): stop the browser from reloading the page on form submit
    // (default HTML form behavior that we don't want here)
    e.preventDefault()
    setError(null)  // clear previous errors

    // Validate: if creating a new resume, a name is required
    if (isNewResume && !resumeName.trim()) {
      setError("Resume name is required")
      return  // stop here, don't submit
    }

    // Determine which group name and parent version ID to use
    let parentVersionId: string | null = null
    let groupName = resumeName.trim()  // for new resumes

    if (!isNewResume) {
      // Adding a version to an existing resume:
      // Find the group the user selected in the dropdown
      const group = groups.find(g => g.resume_group_id === selectedGroupId)
      if (group) {
        groupName = group.group_name   // use the existing group's name

        // parentVersionId: use the explicitly provided default if available,
        // otherwise default to the most recent version in the group (versions[0])
        parentVersionId = defaultParentVersionId ?? group.versions[0].id
      }
    }

    // Call the onSave function passed from the parent component
    const saveResult = await onSave(groupName, versionNote.trim(), parentVersionId)

    // If save failed, show the error in the form
    if (!saveResult.success && saveResult.error) {
      setError(saveResult.error)
    }
    // If save succeeded, the parent component closes the modal
  }

  return (
    // BACKDROP: the dark overlay behind the modal.
    // modal-overlay: CSS class from globals.css for the full-screen dim background
    // backdropFilter: blur: blurs the content behind the modal
    // onClick={onClose}: clicking the backdrop closes the modal
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',  // Safari compatibility prefix
      }}
    >
      {/* THE MODAL BOX itself */}
      {/* e.stopPropagation(): prevent clicks inside the modal from closing it
          (only clicks on the backdrop should close it) */}
      <div className="modal" onClick={(e) => e.stopPropagation()}>

        {/* Title */}
        <h3 className="text-2xl font-semibold mb-4" style={{ color: "var(--ink)" }}>
          Save Resume Version
        </h3>

        {/* Subtitle — changes based on whether creating new or adding to existing */}
        <p className="text-sm mb-6" style={{ color: "var(--ink-fade)" }}>
          {isNewResume
            ? "Create a new resume and save the current state as its first version."
            : "Save the current state as a new version of an existing resume."
          }
        </p>

        <form onSubmit={handleSubmit}>

          {/* ── RESUME GROUP SELECTOR (dropdown) ─────────────────────── */}
          <div className="mb-4">
            <label
              htmlFor="version-group"
              className="block text-sm font-medium mb-2"
              style={{ color: "var(--ink)" }}
            >
              Save To
            </label>

            {/* Show spinner while groups are loading, then show the dropdown */}
            {loadingGroups ? (
              <div className="flex items-center gap-2 py-2">
                <Spinner size={14} inline />
                <span className="text-sm" style={{ color: "var(--ink-fade)" }}>Loading groups...</span>
              </div>
            ) : (
              <select
                id="version-group"
                value={selectedGroupId}              // controlled: React owns the value
                onChange={(e) => setSelectedGroupId(e.target.value)}  // update on change
                className="w-full px-3 py-2 border rounded"
                style={{
                  borderColor: "var(--grid)",
                  borderRadius: "var(--radius-soft)",
                  fontFamily: "var(--font-sans)",
                  backgroundColor: "white",
                }}
                disabled={saving}  // can't change while saving
              >
                {/* Default first option: create a new resume */}
                <option value="new">New Resume</option>
                {/* One option per existing resume group */}
                {groups.map((group) => (
                  <option key={group.resume_group_id} value={group.resume_group_id}>
                    {group.group_name} ({group.versions.length} version{group.versions.length !== 1 ? "s" : ""})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* ── RESUME NAME INPUT (only shown when creating a new resume) ─ */}
          {isNewResume && (
            <div className="mb-4">
              <label
                htmlFor="resume-name"
                className="block text-sm font-medium mb-2"
                style={{ color: "var(--ink)" }}
              >
                Resume Name
              </label>
              <input
                id="resume-name"
                type="text"
                value={resumeName}
                onChange={(e) => setResumeName(e.target.value)}
                placeholder="e.g., Software Engineer - FAANG"
                className="w-full px-3 py-2 border rounded"
                style={{
                  // Show red border if there's an error, otherwise normal border
                  borderColor: error ? "#dc2626" : "var(--grid)",
                  borderRadius: "var(--radius-soft)",
                  fontFamily: "var(--font-sans)",
                }}
                disabled={saving}
                autoFocus  // automatically focus this field when modal opens
              />
            </div>
          )}

          {/* ── VERSION NOTE INPUT (optional, like a git commit message) ─ */}
          <div className="mb-4">
            <label
              htmlFor="version-note"
              className="block text-sm font-medium mb-2"
              style={{ color: "var(--ink)" }}
            >
              Version Note{" "}
              {/* "(optional)" is shown in a lighter color */}
              <span className="font-normal" style={{ color: "var(--ink-fade)" }}>(optional)</span>
            </label>
            <input
              id="version-note"
              type="text"
              value={versionNote}
              onChange={(e) => setVersionNote(e.target.value)}
              // Placeholder changes based on context
              placeholder={isNewResume ? "e.g., Initial draft" : "e.g., Updated skills section"}
              className="w-full px-3 py-2 border rounded"
              style={{
                borderColor: "var(--grid)",
                borderRadius: "var(--radius-soft)",
                fontFamily: "var(--font-sans)",
              }}
              disabled={saving}
              // autoFocus on this field when saving to an existing resume
              // (the name field isn't shown, so this is the first field)
              autoFocus={!isNewResume}
            />
          </div>

          {/* Inline error message — shown in red below the inputs */}
          {error && (
            <p className="text-sm mb-4" style={{ color: "#dc2626" }}>
              {error}
            </p>
          )}

          {/* ── BUTTONS ───────────────────────────────────────────────── */}
          {/* justify-end: push buttons to the right. gap-3: space between them */}
          <div className="flex gap-3 justify-end">
            {/* Cancel button */}
            <button
              type="button"   // important: prevents form submission
              onClick={onClose}
              className="btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>

            {/* Save/Submit button */}
            <button
              type="submit"   // triggers form onSubmit
              className="btn-primary"
              disabled={saving}
            >
              {/* Show spinner + "Saving..." while saving, otherwise just "Save" */}
              {saving ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Spinner size={16} color="white" inline />
                  Saving...
                </span>
              ) : "Save"}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}
