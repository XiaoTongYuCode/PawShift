// This helper reports fullscreen quiet-app state, Caps Lock state, and
// (when auto-shift is enabled) the foreground process and active terminal child
// commands. No window titles, screen images or keystrokes are read.
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

var (
	user   = syscall.NewLazyDLL("user32.dll")
	kernel = syscall.NewLazyDLL("kernel32.dll")
	ntdll  = syscall.NewLazyDLL("ntdll.dll")

	procGetForegroundWindow        = user.NewProc("GetForegroundWindow")
	procGetWindowThreadProcessId   = user.NewProc("GetWindowThreadProcessId")
	procEnumChildWindows           = user.NewProc("EnumChildWindows")
	procGetWindowRect              = user.NewProc("GetWindowRect")
	procMonitorFromWindow          = user.NewProc("MonitorFromWindow")
	procGetMonitorInfoW            = user.NewProc("GetMonitorInfoW")
	procGetKeyState                = user.NewProc("GetKeyState")
	procSetProcessDPIAware         = user.NewProc("SetProcessDPIAware")
	procOpenProcess                = kernel.NewProc("OpenProcess")
	procCloseHandle                = kernel.NewProc("CloseHandle")
	procQueryFullProcessImageNameW = kernel.NewProc("QueryFullProcessImageNameW")
	procNtQueryInformationProcess  = ntdll.NewProc("NtQueryInformationProcess")
)

const (
	processQueryLimitedInfo       = 0x1000
	processCommandLineInformation = 60
	statusInfoLengthMismatch      = 0xC0000004
	statusBufferTooSmall          = 0xC0000023
	statusBufferOverflow          = 0x80000005
)

type rect struct{ left, top, right, bottom int32 }
type monitor struct {
	size         uint32
	bounds, work rect
	flags        uint32
}

type unicodeString struct {
	length        uint16
	maximumLength uint16
	buffer        uintptr
}

type frontmostInfo struct {
	PID  uint32 `json:"pid"`
	Name string `json:"name"`
	Path string `json:"path"`
}

type procInfo struct {
	PID  uint32 `json:"pid"`
	PPID uint32 `json:"ppid"`
	Name string `json:"name"`
	Args string `json:"args"`
}

var (
	enumHostPID       uint32
	enumFoundPID      uint32
	enumChildCallback = syscall.NewCallback(func(hwnd uintptr, _ uintptr) uintptr {
		var pid uint32
		procGetWindowThreadProcessId.Call(hwnd, uintptr(unsafe.Pointer(&pid)))
		if pid != 0 && pid != enumHostPID {
			enumFoundPID = pid
			return 0
		}
		return 1
	})
)

func queryProcessPath(pid uint32) string {
	if pid == 0 {
		return ""
	}
	handle, _, _ := procOpenProcess.Call(processQueryLimitedInfo, 0, uintptr(pid))
	if handle == 0 {
		return ""
	}
	defer procCloseHandle.Call(handle)
	var buf [32768]uint16
	n := uint32(len(buf))
	ok, _, _ := procQueryFullProcessImageNameW.Call(handle, 0, uintptr(unsafe.Pointer(&buf[0])), uintptr(unsafe.Pointer(&n)))
	if ok == 0 {
		return ""
	}
	return filepath.Clean(syscall.UTF16ToString(buf[:n]))
}

func queryProcessCommandLine(pid uint32) string {
	if pid == 0 {
		return ""
	}
	handle, _, _ := procOpenProcess.Call(processQueryLimitedInfo, 0, uintptr(pid))
	if handle == 0 {
		return ""
	}
	defer procCloseHandle.Call(handle)

	buf := make([]byte, 1024)
	var retLen uint32
	r1, _, _ := procNtQueryInformationProcess.Call(
		handle,
		processCommandLineInformation,
		uintptr(unsafe.Pointer(&buf[0])),
		uintptr(len(buf)),
		uintptr(unsafe.Pointer(&retLen)),
	)
	status := uint32(r1)
	if status == statusInfoLengthMismatch || status == statusBufferTooSmall || status == statusBufferOverflow {
		if retLen == 0 || retLen > 131072 {
			return ""
		}
		buf = make([]byte, retLen)
		r1, _, _ = procNtQueryInformationProcess.Call(
			handle,
			processCommandLineInformation,
			uintptr(unsafe.Pointer(&buf[0])),
			uintptr(len(buf)),
			uintptr(unsafe.Pointer(&retLen)),
		)
		status = uint32(r1)
	}
	if status != 0 || len(buf) < int(unsafe.Sizeof(unicodeString{})) {
		return ""
	}
	u := (*unicodeString)(unsafe.Pointer(&buf[0]))
	if u.length == 0 || u.buffer == 0 {
		return ""
	}
	base := uintptr(unsafe.Pointer(&buf[0]))
	if u.buffer < base {
		return ""
	}
	off := int(u.buffer - base)
	byteLen := int(u.length)
	if off < 0 || byteLen <= 0 || off+byteLen > len(buf) {
		return ""
	}
	n := byteLen / 2
	u16 := make([]uint16, n)
	for i := 0; i < n; i++ {
		u16[i] = uint16(buf[off+2*i]) | uint16(buf[off+2*i+1])<<8
	}
	return syscall.UTF16ToString(u16)
}

func stripExe(base string) string {
	if len(base) >= 4 && strings.EqualFold(base[len(base)-4:], ".exe") {
		return base[:len(base)-4]
	}
	return base
}

func getFrontmost() *frontmostInfo {
	hwnd, _, _ := procGetForegroundWindow.Call()
	if hwnd == 0 {
		return nil
	}
	var pid uint32
	procGetWindowThreadProcessId.Call(hwnd, uintptr(unsafe.Pointer(&pid)))
	if pid == 0 {
		return nil
	}
	appPath := queryProcessPath(pid)
	if strings.EqualFold(filepath.Base(appPath), "ApplicationFrameHost.exe") {
		enumHostPID = pid
		enumFoundPID = 0
		procEnumChildWindows.Call(hwnd, enumChildCallback, 0)
		if enumFoundPID != 0 {
			if childPath := queryProcessPath(enumFoundPID); childPath != "" {
				pid = enumFoundPID
				appPath = childPath
			}
		}
	}
	if appPath == "" {
		return nil
	}
	return &frontmostInfo{
		PID:  pid,
		Name: stripExe(filepath.Base(appPath)),
		Path: appPath,
	}
}

func isSystemHost(name string) bool {
	switch strings.ToLower(name) {
	case "", "system", "explorer.exe", "services.exe", "svchost.exe", "csrss.exe", "wininit.exe", "winlogon.exe", "smss.exe":
		return true
	default:
		return false
	}
}

func getDescendantProcesses(rootPID uint32) []procInfo {
	out := make([]procInfo, 0)
	if rootPID == 0 {
		return out
	}
	snap, err := syscall.CreateToolhelp32Snapshot(syscall.TH32CS_SNAPPROCESS, 0)
	if err != nil {
		return out
	}
	defer syscall.CloseHandle(snap)

	type entry struct {
		pid  uint32
		ppid uint32
		name string
	}
	byPID := make(map[uint32]entry)
	children := make(map[uint32][]uint32)

	var pe syscall.ProcessEntry32
	pe.Size = uint32(unsafe.Sizeof(pe))
	if err := syscall.Process32First(snap, &pe); err != nil {
		return out
	}
	for {
		name := syscall.UTF16ToString(pe.ExeFile[:])
		e := entry{pid: pe.ProcessID, ppid: pe.ParentProcessID, name: name}
		byPID[e.pid] = e
		if e.pid != e.ppid {
			children[e.ppid] = append(children[e.ppid], e.pid)
		}
		pe.Size = uint32(unsafe.Sizeof(pe))
		if err := syscall.Process32Next(snap, &pe); err != nil {
			break
		}
	}

	startPID := rootPID
	if cur, ok := byPID[rootPID]; ok {
		lower := strings.ToLower(cur.name)
		if lower == "conhost.exe" || lower == "openconsole.exe" {
			if parent, hasParent := byPID[cur.ppid]; hasParent && !isSystemHost(parent.name) {
				startPID = parent.pid
			}
		}
	}

	type visited struct {
		e     entry
		depth int
	}
	seen := map[uint32]bool{startPID: true}
	queue := []visited{}
	if root, ok := byPID[startPID]; ok {
		queue = append(queue, visited{e: root, depth: 0})
	} else {
		queue = append(queue, visited{e: entry{pid: startPID}, depth: 0})
	}
	collected := make([]visited, 0, 16)
	for len(queue) > 0 && len(collected) < 256 {
		cur := queue[0]
		queue = queue[1:]
		if cur.e.name != "" {
			collected = append(collected, cur)
		}
		for _, childPID := range children[cur.e.pid] {
			if seen[childPID] {
				continue
			}
			seen[childPID] = true
			if child, ok := byPID[childPID]; ok {
				queue = append(queue, visited{e: child, depth: cur.depth + 1})
			}
		}
	}

	// Prefer deeper leaf processes (e.g. CLI tools under a shell), breaking ties by newer PID.
	sort.Slice(collected, func(i, j int) bool {
		if collected[i].depth != collected[j].depth {
			return collected[i].depth > collected[j].depth
		}
		return collected[i].e.pid > collected[j].e.pid
	})

	for _, item := range collected {
		args := queryProcessCommandLine(item.e.pid)
		if args == "" {
			args = queryProcessPath(item.e.pid)
		}
		if args == "" {
			args = item.e.name
		}
		out = append(out, procInfo{
			PID:  item.e.pid,
			PPID: item.e.ppid,
			Name: item.e.name,
			Args: args,
		})
	}
	return out
}

func runAutoShiftLoop() {
	scanner := bufio.NewScanner(os.Stdin)
	writer := bufio.NewWriter(os.Stdout)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		var payload any
		if line == "frontmost" {
			payload = getFrontmost()
		} else if strings.HasPrefix(line, "procs ") {
			if pid, err := strconv.ParseUint(strings.TrimSpace(line[6:]), 10, 32); err == nil {
				payload = getDescendantProcesses(uint32(pid))
			} else {
				payload = []procInfo{}
			}
		}
		b, err := json.Marshal(payload)
		if err != nil {
			b = []byte("null")
		}
		writer.Write(b)
		writer.WriteByte('\n')
		writer.Flush()
	}
}

func quiet(targets map[string]bool) bool {
	hwnd, _, _ := procGetForegroundWindow.Call()
	if hwnd == 0 {
		return false
	}
	var pid uint32
	procGetWindowThreadProcessId.Call(hwnd, uintptr(unsafe.Pointer(&pid)))
	appPath := queryProcessPath(pid)
	if appPath == "" || !targets[strings.ToLower(appPath)] {
		return false
	}
	var box rect
	mr := monitor{}
	mr.size = uint32(unsafe.Sizeof(mr))
	ok, _, _ := procGetWindowRect.Call(hwnd, uintptr(unsafe.Pointer(&box)))
	if ok == 0 {
		return false
	}
	screen, _, _ := procMonitorFromWindow.Call(hwnd, 2)
	ok, _, _ = procGetMonitorInfoW.Call(screen, uintptr(unsafe.Pointer(&mr)))
	if ok == 0 {
		return false
	}
	b := mr.bounds
	return box.left <= b.left+1 && box.top <= b.top+1 && box.right >= b.right-1 && box.bottom >= b.bottom-1
}

func main() {
	if len(os.Args) == 2 && os.Args[1] == "--caps" {
		v, _, _ := procGetKeyState.Call(0x14)
		fmt.Print(v & 1)
		return
	}
	if len(os.Args) == 2 && os.Args[1] == "--frontmost" {
		b, _ := json.Marshal(getFrontmost())
		fmt.Println(string(b))
		return
	}
	if len(os.Args) == 2 && os.Args[1] == "--autoshift" {
		runAutoShiftLoop()
		return
	}
	targets := map[string]bool{}
	for _, p := range os.Args[1:] {
		targets[strings.ToLower(filepath.Clean(p))] = true
	}
	procSetProcessDPIAware.Call()
	go func() { io.Copy(io.Discard, os.Stdin); os.Exit(0) }()
	previous := ""
	for {
		v := "0"
		if quiet(targets) {
			v = "1"
		}
		if previous != v {
			fmt.Println(v)
			previous = v
		}
		time.Sleep(time.Second)
	}
}
