# Critter Chaos profiles

Open the game to start playing. The buddy portrait next to the wallet opens
**My profile** on phones and desktops. Each browser profile gets a separate
player number, wallet, collection, missions and arcade progress, even on the
same Wi-Fi. Tabs in one browser share a player. Private windows, other
browsers and different hostnames (including localhost and critter.local)
can start as different players.

## Bring back your original single save

1. Stop the server and back up your SQLite database. From the repository
   root on the host laptop, run the following once.

   ```sh
   go run ./cmd/critter -legacy-key
   ```

   If you normally use `-critter-db PATH`, use
   `go run ./cmd/critter -db PATH -legacy-key` with that same file.
2. Keep the printed recovery key private. The command exits without
   starting a listener. Every repeat replaces the previous key for the
   original player only. A fresh database has no old save to recover.
3. Start the game as usual. Tap your portrait, paste the key under
   **Use an existing save** and select **Restore save**. The old save
   belongs to player #0001. No visitor receives that profile automatically.

The first open copies the old save into the players table in a transaction.
The original single row stays untouched. Later starts keep the newer progress.
Older builds only see the old row. Do not alternate builds or run two
servers against the same file.

## Link a device or switch players

- Choose **Create recovery key** and keep the key in a password manager.
  It is shown once. Anyone with the key can use the save. The player
  number alone cannot restore it.
- On the other device, open the same server and use **Restore save**.
  Both devices can now play the same profile. Progress is stored on the
  host. A recovery key cannot restore a deleted database.
- To switch, keep your current key first. Choose **Start a new guest
  profile** or restore another key. This switches all tabs in that browser.
  Saves are separate and progress is never merged.
- **Replace recovery key** invalidates the old key for future restores.
  Existing linked sessions stay connected. Switch to a new guest before
  leaving a shared device.
- The browser session lasts up to one year. Clearing cookies or losing
  the session without a key can strand a profile. If another browser is
  still linked, use it to generate a replacement.

Use HTTPS for remote access and keep the server on a trusted LAN. The
database stores hashes of session tokens and recovery keys. Active
minigame runs are tied to a player, expire after an hour and end when the
server restarts. Completed rewards persist.
