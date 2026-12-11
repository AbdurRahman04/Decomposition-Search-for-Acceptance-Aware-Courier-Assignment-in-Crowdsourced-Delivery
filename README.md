# Decomposition Search for Acceptance-Aware Courier Assignment in Crowdsourced Delivery

ISE571 Heuristic Search Methods, KFUPM — Term Project, Group 9
Jerry Joel, Abdur Rahman and Mustafa Hamed

This repository contains the code and results of our term project report. The project extends Alromema et al., "Hybrid optimization framework for crowdsourced last-mile delivery" (IEEE SM 2026). Nine methods (SA, GA, AGA, TS, ATS, VNS, ALNS, GEO and the proposed DEC) are compared with an exact MILP on ten instances built from Shgardi data.

## Explore the project

* [Open in Google Colab](https://colab.research.google.com/github/AbdurRahman04/AbdurRahman04-Decomposition-Search-for-Acceptance-Aware-Courier-Assignment-in-Crowdsourced-Delivery/blob/main/AA_CHRAP_extension_v4_documented.ipynb)
* [Read the notebook on GitHub](AA_CHRAP_extension_v4_documented.ipynb)
* [Explore the interactive charts](https://AbdurRahman04.github.io/AbdurRahman04-Decomposition-Search-for-Acceptance-Aware-Courier-Assignment-in-Crowdsourced-Delivery/)

The preview shows the reported mean ranks for all nine methods and three reported acceptance and distance settings. The notebook generates the full results archive when run.

## Files
| File | Content |
|---|---|
| `AA_CHRAP_extension_v4_documented.ipynb` | complete experiment, with explanations of each step |
| `docs/index.html` | interactive charts from the values reported in the notebook |

## How to run
1. Open the notebook in Google Colab.
2. Choose **Runtime → Run all**.

The input data are downloaded automatically from the original repository ([ai4smlab/Crowdsourced-LMD](https://github.com/ai4smlab/Crowdsourced-LMD), commit `52fd118`) and checked by their SHA-256 fingerprints. No upload is needed. The full run took about 3 to 4 hours on a standard Colab CPU runtime. Smaller settings for a quick test are described in Section 3 of the notebook.

## Data
The data belong to the AI for Smart Mobility Lab and are used under the Apache-2.0 licence of their repository. They are not copied into this repository.
