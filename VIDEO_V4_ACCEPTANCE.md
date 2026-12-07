# OctoGate v4 final presentation acceptance

Final approved public video: <https://youtu.be/v2EjqGCWVhw>. Local export: `OctoGate-final-demo-v4.mp4` (2:24.20, 1920×1080, 30 fps, H.264 video, AAC audio). The supplied `narration-final.mp3` remains the sole narration source (2:22.8375); its playback rate and the 47-scene structure are unchanged. Versions one, two, and three were not edited.

| Time | Targeted correction and accepted observation |
| --- | --- |
| 0:36–0:50 | Funds allocation appears at 0:38.72–0:40.40; Atlas's individual protection settings at 0:40.40–0:42.60; the global rule builder at 0:42.60–0:45.40; TapeOut coordination at 0:45.40–0:49.84. The combined subtitle was split at 0:40.40 without changing spoken words. |
| 0:36–2:15 | Application/evidence footage uses aspect-preserving fit in a 16:9 stage. Scene labels and the simulated-funds disclosure sit in the top matte, not on application headings or controls. Captions sit over a dark lower rail on browser footage and have a dark box on graphics. |
| 1:08.18–1:10.42 | Held genuine Activity result shows Atlas rejected with `ROBOT_RESERVE_FLOOR`. The preceding recorded request shows $301 against Atlas's $300 allocation. |
| 1:10.42–1:19.66 | Atlas's $50 weekly setting, owner-entered simulated loss, second $1 request, and Activity denial `MAX_WEEKLY_LOSS` remain visible in sequence. The owner-entered loss is not presented as a verified fill. |
| 1:19.66–1:23.34 | Nova's separate $1 sandbox request and Activity `allowed`/`confirmed` result show independent eligibility; the narration does not imply an on-chain fill. |
| 1:26.56–1:40.64 | The actual Atlas-loss-to-Orion rule builder and Orion's subsequent request lead to the visibly recorded `AUTOMATION_RULE_RESTRICTED` rejection, not merely the request modal. |
| 1:44.54–1:59.52 | Full historical X Layer receipt table is readable. Nova's conflicting reverted 0x0 row is distinctly highlighted at 1:50.76–1:53.22; Orion's success and Nova's later success remain separate rows. |
| 1:59.52–2:03.04 | Genuine historical Nova receipt is followed by enlarged captured Breaker #17 explanation and `step(17, 0x00, 0x0c) → deny 0x00`. On-screen text explicitly distinguishes the separate previous-block replay from the reverted transaction receipt. |

Acceptance checks on the final export: full H.264/AAC decode completed without errors; no black-frame interval was reported by `blackdetect=d=0.12:pix_th=0.07:pic_th=0.98`; four one-second-sampled contact sheets cover the full 2:24 timeline; full-resolution frames of each corrected segment were visually inspected. The output is below three minutes. Captions use the original speech timing except for the single value-proposition split. Historical mainnet receipt status and the separately reproduced circuit result are presented as distinct evidence. No application code, production data, contracts, wallets, or transactions were changed.

The local `v4-production` folder contains the updated subtitles, assembly manifest and representative frames. The [V4 assembly script](scripts/video-v4-assemble.mjs) is retained for provenance; it requires the privately held V3 production assets, raw evidence recording and supplied narration at the local paths recorded in the script. These source assets and the final media are not committed to this repository. The script alone is not a self-contained reproduction package.
