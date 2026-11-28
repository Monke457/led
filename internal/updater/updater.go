package updater

import (
	"log"
	"os/exec"
)

func TriggerUpdate() error {
	cmd := exec.Command("sudo", "-n", "/usr/bin/systemctl", "start", "--no-block", "breadwall-update.service")

	out, err := cmd.CombinedOutput()
	
	if len(out) > 0 {
    	log.Print(string(out))
	}

	return err
}
