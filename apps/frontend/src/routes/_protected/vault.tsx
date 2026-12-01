import { createFileRoute } from "@tanstack/react-router";
import { VaultPage } from "../../components/vault/VaultPage";

// The private space: its own passphrase, albums kept outside the library, and
// nothing reachable without the unlock grant.
export const Route = createFileRoute("/_protected/vault")({
  component: VaultPage,
});
