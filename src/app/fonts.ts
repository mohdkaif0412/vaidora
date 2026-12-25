import { Anek_Devanagari, Bricolage_Grotesque, Instrument_Sans } from "next/font/google";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument", display: "swap" });
// Neither brand font has Devanagari. Anek shares their proportions and loads only when Hindi text appears.
const anek = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-anek", display: "swap", preload: false });

export const fontVariables = `${bricolage.variable} ${instrument.variable} ${anek.variable}`;
