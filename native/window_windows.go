// This helper reports only whether a selected program covers its monitor.
// No window titles, screen images or text input are read.
package main

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

var user = syscall.NewLazyDLL("user32.dll")
var kernel = syscall.NewLazyDLL("kernel32.dll")

type rect struct{ left, top, right, bottom int32 }
type monitor struct {
	size         uint32
	bounds, work rect
	flags        uint32
}

func quiet(targets map[string]bool) bool {
	hwnd, _, _ := user.NewProc("GetForegroundWindow").Call()
	if hwnd == 0 {
		return false
	}
	var pid uint32
	user.NewProc("GetWindowThreadProcessId").Call(hwnd, uintptr(unsafe.Pointer(&pid)))
	handle, _, _ := kernel.NewProc("OpenProcess").Call(0x1000, 0, uintptr(pid))
	if handle == 0 {
		return false
	}
	defer kernel.NewProc("CloseHandle").Call(handle)
	var buf [32768]uint16
	n := uint32(len(buf))
	ok, _, _ := kernel.NewProc("QueryFullProcessImageNameW").Call(handle, 0, uintptr(unsafe.Pointer(&buf[0])), uintptr(unsafe.Pointer(&n)))
	if ok == 0 || !targets[strings.ToLower(filepath.Clean(syscall.UTF16ToString(buf[:n])))] {
		return false
	}
	var box rect
	mr := monitor{}
	mr.size = uint32(unsafe.Sizeof(mr))
	ok, _, _ = user.NewProc("GetWindowRect").Call(hwnd, uintptr(unsafe.Pointer(&box)))
	if ok == 0 {
		return false
	}
	screen, _, _ := user.NewProc("MonitorFromWindow").Call(hwnd, 2)
	ok, _, _ = user.NewProc("GetMonitorInfoW").Call(screen, uintptr(unsafe.Pointer(&mr)))
	if ok == 0 {
		return false
	}
	b := mr.bounds
	return box.left <= b.left+1 && box.top <= b.top+1 && box.right >= b.right-1 && box.bottom >= b.bottom-1
}
func main() {
	if len(os.Args) == 2 && os.Args[1] == "--caps" {
		v, _, _ := user.NewProc("GetKeyState").Call(0x14)
		fmt.Print(v & 1)
		return
	}
	targets := map[string]bool{}
	for _, p := range os.Args[1:] {
		targets[strings.ToLower(filepath.Clean(p))] = true
	}
	user.NewProc("SetProcessDPIAware").Call()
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
