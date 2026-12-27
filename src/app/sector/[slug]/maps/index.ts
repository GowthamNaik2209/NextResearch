import type { StaticImageData } from "next/image";
import aerospaceDark from "./aerospace-dark.jpg";
import aerospaceLight from "./aerospace-light.jpg";
import autosDark from "./autos-dark.jpg";
import autosLight from "./autos-light.jpg";
import banksDark from "./banks-dark.jpg";
import banksLight from "./banks-light.jpg";
import capmarketsDark from "./capmarkets-dark.jpg";
import capmarketsLight from "./capmarkets-light.jpg";
import chemicalsDark from "./chemicals-dark.jpg";
import chemicalsLight from "./chemicals-light.jpg";
import consumerbrandsDark from "./consumerbrands-dark.jpg";
import consumerbrandsLight from "./consumerbrands-light.jpg";
import consumerinternetDark from "./consumerinternet-dark.jpg";
import consumerinternetLight from "./consumerinternet-light.jpg";
import datacenterDark from "./datacenter-dark.jpg";
import datacenterLight from "./datacenter-light.jpg";
import defenceprocDark from "./defenceproc-dark.jpg";
import defenceprocLight from "./defenceproc-light.jpg";
import ecmsDark from "./ecms-dark.jpg";
import ecmsLight from "./ecms-light.jpg";
import energyDark from "./energy-dark.jpg";
import energyLight from "./energy-light.jpg";
import ev4wDark from "./ev4w-dark.jpg";
import ev4wLight from "./ev4w-light.jpg";
import fmcgDark from "./fmcg-dark.jpg";
import fmcgLight from "./fmcg-light.jpg";
import greenh2Dark from "./greenh2-dark.jpg";
import greenh2Light from "./greenh2-light.jpg";
import hospitalsDark from "./hospitals-dark.jpg";
import hospitalsLight from "./hospitals-light.jpg";
import hotelsDark from "./hotels-dark.jpg";
import hotelsLight from "./hotels-light.jpg";
import insuranceDark from "./insurance-dark.jpg";
import insuranceLight from "./insurance-light.jpg";
import itservicesDark from "./itservices-dark.jpg";
import itservicesLight from "./itservices-light.jpg";
import machineryDark from "./machinery-dark.jpg";
import machineryLight from "./machinery-light.jpg";
import metalsDark from "./metals-dark.jpg";
import metalsLight from "./metals-light.jpg";
import navalDark from "./naval-dark.jpg";
import navalLight from "./naval-light.jpg";
import pharmaDark from "./pharma-dark.jpg";
import pharmaLight from "./pharma-light.jpg";
import pliaccDark from "./pliacc-dark.jpg";
import pliaccLight from "./pliacc-light.jpg";
import railwaysDark from "./railways-dark.jpg";
import railwaysLight from "./railways-light.jpg";
import rareearthDark from "./rareearth-dark.jpg";
import rareearthLight from "./rareearth-light.jpg";
import realestateDark from "./realestate-dark.jpg";
import realestateLight from "./realestate-light.jpg";
import semicon2Dark from "./semicon2-dark.jpg";
import semicon2Light from "./semicon2-light.jpg";
import semiconductorsDark from "./semiconductors-dark.jpg";
import semiconductorsLight from "./semiconductors-light.jpg";
import solarmodulesDark from "./solarmodules-dark.jpg";
import solarmodulesLight from "./solarmodules-light.jpg";
import telecom5gDark from "./telecom5g-dark.jpg";
import telecom5gLight from "./telecom5g-light.jpg";
import transmissionDark from "./transmission-dark.jpg";
import transmissionLight from "./transmission-light.jpg";

// Pictures of the 3D maps for the industry pages, one per theme: <slug>-light.jpg and <slug>-dark.jpg
// in this folder, taken from the explorer by scripts/capture-sector-maps.mjs (run it when a map changes;
// it rewrites the list below). `phone` is the upright pair with larger labels, shown on phones when it
// has been taken (PHONE=1). An industry with no picture here shows none.
export type MapPicture = { light: StaticImageData; dark: StaticImageData; phone?: { light: StaticImageData; dark: StaticImageData } };

export const MAP_PICTURES: Partial<Record<string, MapPicture>> = {
  aerospace: { light: aerospaceLight, dark: aerospaceDark },
  autos: { light: autosLight, dark: autosDark },
  banks: { light: banksLight, dark: banksDark },
  capmarkets: { light: capmarketsLight, dark: capmarketsDark },
  chemicals: { light: chemicalsLight, dark: chemicalsDark },
  consumerbrands: { light: consumerbrandsLight, dark: consumerbrandsDark },
  consumerinternet: { light: consumerinternetLight, dark: consumerinternetDark },
  datacenter: { light: datacenterLight, dark: datacenterDark },
  defenceproc: { light: defenceprocLight, dark: defenceprocDark },
  ecms: { light: ecmsLight, dark: ecmsDark },
  energy: { light: energyLight, dark: energyDark },
  ev4w: { light: ev4wLight, dark: ev4wDark },
  fmcg: { light: fmcgLight, dark: fmcgDark },
  greenh2: { light: greenh2Light, dark: greenh2Dark },
  hospitals: { light: hospitalsLight, dark: hospitalsDark },
  hotels: { light: hotelsLight, dark: hotelsDark },
  insurance: { light: insuranceLight, dark: insuranceDark },
  itservices: { light: itservicesLight, dark: itservicesDark },
  machinery: { light: machineryLight, dark: machineryDark },
  metals: { light: metalsLight, dark: metalsDark },
  naval: { light: navalLight, dark: navalDark },
  pharma: { light: pharmaLight, dark: pharmaDark },
  pliacc: { light: pliaccLight, dark: pliaccDark },
  railways: { light: railwaysLight, dark: railwaysDark },
  rareearth: { light: rareearthLight, dark: rareearthDark },
  realestate: { light: realestateLight, dark: realestateDark },
  semicon2: { light: semicon2Light, dark: semicon2Dark },
  semiconductors: { light: semiconductorsLight, dark: semiconductorsDark },
  solarmodules: { light: solarmodulesLight, dark: solarmodulesDark },
  telecom5g: { light: telecom5gLight, dark: telecom5gDark },
  transmission: { light: transmissionLight, dark: transmissionDark },
};
