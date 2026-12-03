import Foundation
let target = URL(fileURLWithPath: "/Applications", isDirectory: true)
let data = try target.bookmarkData(options: [.suitableForBookmarkFile, .minimalBookmark], includingResourceValuesForKeys: nil, relativeTo: nil)
try URL.writeBookmarkData(data, to: URL(fileURLWithPath: CommandLine.arguments[1]))
import AppKit
// Obtain Finder's native folder artwork on a separate file so the target stays untouched.
let carrier = CommandLine.arguments[1] + ".icon"
FileManager.default.createFile(atPath: carrier, contents: nil)
let workspace = NSWorkspace.shared
precondition(workspace.setIcon(workspace.icon(forFile: target.path), forFile: carrier, options: []))
let resolved = try URL(resolvingAliasFileAt: URL(fileURLWithPath: CommandLine.arguments[1]), options: [.withoutUI, .withoutMounting])
precondition(resolved.standardizedFileURL.path == target.path)
