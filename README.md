# Decomposition Search for Acceptance-Aware Courier Assignment in Crowdsourced Delivery

ISE571 Heuristic Search Methods, KFUPM — Term Project, Group 9
Jerry Joel, Abdur Rahman and Mustafa Hamed

This repository contains the code and results of our term project report. The project extends Alromema et al., "Hybrid optimization framework for crowdsourced last-mile delivery" (IEEE SM 2026). Nine methods (SA, GA, AGA, TS, ATS, VNS, ALNS, GEO and the proposed DEC) are compared with an exact MILP on ten instances built from Shgardi data.

## Explore the project

| Resource | Open |
| --- | --- |
| Complete experiment notebook | [![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/AbdurRahman04/AbdurRahman04-Decomposition-Search-for-Acceptance-Aware-Courier-Assignment-in-Crowdsourced-Delivery/blob/main/AA_CHRAP_extension_v4_documented.ipynb) |
| Interactive results | **[Explore the dashboard](https://abdurrahman04.github.io/AbdurRahman04-Decomposition-Search-for-Acceptance-Aware-Courier-Assignment-in-Crowdsourced-Delivery/?v=couriers1)** |
| DEC replay on Shgardi data | **[Open the courier route view](https://abdurrahman04.github.io/AbdurRahman04-Decomposition-Search-for-Acceptance-Aware-Courier-Assignment-in-Crowdsourced-Delivery/?v=couriers1#dec-chart)** |
| Notebook source | [Read on GitHub](AA_CHRAP_extension_v4_documented.ipynb) |

### Courier route view on the Shgardi instance

[![Courier origins, hubs and delivery requests in the Shgardi instance](docs/dec_courier_view.png)](https://abdurrahman04.github.io/AbdurRahman04-Decomposition-Search-for-Acceptance-Aware-Courier-Assignment-in-Crowdsourced-Delivery/?v=couriers1#dec-chart)

Open the courier view to replay DEC, inspect assignments, and trace a delivery from its courier through the assigned hub to the request. The map uses the model’s straight travel legs and the original Shgardi locations in relative kilometers. Truck, bike and van icons are illustrative. The dashboard also has method rankings and a distance budget slider. The notebook generates the full results archive when run.

## Files
| File | Content |
|---|---|
| `AA_CHRAP_extension_v4_documented.ipynb` | complete experiment, with explanations of each step |
| `docs/index.html` | courier replay and interactive charts from the values reported in the notebook |

## How to run
1. Open the notebook in Google Colab.
2. Choose **Runtime → Run all**.

The input data are downloaded automatically from the original repository ([ai4smlab/Crowdsourced-LMD](https://github.com/ai4smlab/Crowdsourced-LMD), commit `52fd118`) and checked by their SHA-256 fingerprints. No upload is needed. The full run took about 3 to 4 hours on a standard Colab CPU runtime. Smaller settings for a quick test are described in Section 3 of the notebook.

## Data
The data belong to the AI for Smart Mobility Lab and are used under the Apache-2.0 licence of their repository. They are not copied into this repository.
