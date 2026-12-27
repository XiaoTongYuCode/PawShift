// Runs outside the install tree so Inno Setup can replace every app file.
package main

import (
	"crypto/sha256"
	"encoding/hex"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"syscall"
)

func main() {
	if len(os.Args) != 5 {
		return
	}
	pid, err := strconv.Atoi(os.Args[1])
	if err != nil || pid != os.Getppid() {
		return
	}
	installer, digest, app := os.Args[2], os.Args[3], os.Args[4]
	parent, err := syscall.OpenProcess(syscall.SYNCHRONIZE, false, uint32(pid))
	if err != nil {
		return
	}
	defer syscall.CloseHandle(parent)

	// Hold a read-only sharing lock through installation. Hash the actual file
	// again before telling the app it is safe to quit.
	name, err := syscall.UTF16PtrFromString(installer)
	if err != nil {
		return
	}
	handle, err := syscall.CreateFile(name, syscall.GENERIC_READ, syscall.FILE_SHARE_READ,
		nil, syscall.OPEN_EXISTING, syscall.FILE_ATTRIBUTE_NORMAL, 0)
	if err != nil {
		return
	}
	file := os.NewFile(uintptr(handle), installer)
	defer file.Close()
	h := sha256.New()
	if _, err := io.Copy(h, file); err != nil || hex.EncodeToString(h.Sum(nil)) != digest {
		return
	}
	if _, err = os.Stdout.Write([]byte{1}); err != nil {
		return
	}
	os.Stdout.Close()
	if status, err := syscall.WaitForSingleObject(parent, 60000); err != nil || status != syscall.WAIT_OBJECT_0 {
		return
	}

	setup := exec.Command(installer, "/VERYSILENT", "/SP-", "/SUPPRESSMSGBOXES",
		"/NORESTART", "/NOCLOSEAPPLICATIONS", "/NORESTARTAPPLICATIONS", "/DIR="+filepath.Dir(app))
	setup.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	// Inno Setup rolls back a failed install. Reopen the remaining copy either way.
	_ = setup.Run()
	file.Close()
	os.Remove(installer)
	next := exec.Command(app, "--workbench")
	next.Dir = filepath.Dir(app)
	_ = next.Start()
}
