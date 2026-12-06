import { loadLab, parseLab } from "../src/registry.js";
import { requireLiveSettings, safeError } from "../src/live.js";
try {
  const args = process.argv.slice(2),
    name = parseLab(args[0]);
  if (args.slice(1).some((a) => !["--live", "--starter"].includes(a)))
    throw Error("Supported flags: --starter or --live");
  if (args.includes("--starter") && args.includes("--live"))
    throw Error(
      "Complete the offline starter before using the separate live examples",
    );
  const settings = requireLiveSettings(args, process.env);
  const result = settings
    ? await (await import("../src/live.js")).runLive(name, settings)
    : await (
        await loadLab(name, args.includes("--starter") ? "starter" : "solution")
      ).demonstrate();
  console.log(
    JSON.stringify(
      { mode: settings ? "live" : "offline", lab: name, result },
      null,
      2,
    ),
  );
} catch (error) {
  console.error(safeError(error));
  process.exitCode = 1;
}
