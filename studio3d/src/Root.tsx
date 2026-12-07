import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { HimalayaShort1, HIMALAYA1_FRAMES } from "./videos/himalaya/Himalaya";
import { HimalayaShort2, HIMALAYA2_FRAMES } from "./videos/himalaya2/Himalaya2";
import { HimalayaShort3, HIMALAYA3_FRAMES } from "./videos/himalaya3/Himalaya3";
import { HimalayaShort4, HIMALAYA4_FRAMES } from "./videos/himalaya4/Himalaya4";
import { HimalayaShort5, HIMALAYA5_FRAMES } from "./videos/himalaya5/Himalaya5";
import { BrandEN, BRAND_EN_FRAMES } from "./videos/brand_en/BrandEN";
import { Vasa, VASA_FRAMES } from "./videos/vasa/Vasa";
import { Pisa, PISA_FRAMES } from "./videos/pisa/Pisa";
import { Mars, MARS_FRAMES } from "./videos/mars/Mars";
import { Microwave, MICROWAVE_FRAMES } from "./videos/microwave/Microwave";
import { EmuWar, EMUWAR_FRAMES } from "./videos/emuwar/EmuWar";
import { Sticky, STICKY_FRAMES } from "./videos/sticky/Sticky";
import { Manjhi, MANJHI_FRAMES } from "./videos/manjhi/Manjhi";
import { ForestMan, FOREST_FRAMES } from "./videos/forestman/ForestMan";
import { Shakuntala, SHAK_FRAMES } from "./videos/shakuntala/Shakuntala";
import { Bargad, BARGAD_FRAMES } from "./videos/bargad/Bargad";
import { Gadha, GADHA_FRAMES } from "./videos/gadha/Gadha";

export const Root: React.FC = () => (
  <>
    {/* template: "The Bridge That Fell for a Song" (from the free cartoon-3d-short skill) */}
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    {/* Your Channel: Himalaya Mein Samundar, Bhaag 1 (2026-12-04), 60 fps */}
    <Composition id="HimalayaShort1" component={HimalayaShort1} durationInFrames={HIMALAYA1_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="HimalayaShort2" component={HimalayaShort2} durationInFrames={HIMALAYA2_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="HimalayaShort3" component={HimalayaShort3} durationInFrames={HIMALAYA3_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="HimalayaShort4" component={HimalayaShort4} durationInFrames={HIMALAYA4_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="HimalayaShort5" component={HimalayaShort5} durationInFrames={HIMALAYA5_FRAMES} fps={60} width={1080} height={1920} />
    {/* English channel art (2026-12-05): banner 2560x1440 + profile 1080x1080, stills only (thumb mode) */}
    <Composition id="BrandBannerEN" component={BrandEN} durationInFrames={BRAND_EN_FRAMES} fps={60} width={2560} height={1440} />
    <Composition id="BrandProfileEN" component={BrandEN} durationInFrames={BRAND_EN_FRAMES} fps={60} width={1080} height={1080} />
    {/* English channel: The Vasa (2026-12-05), 60 fps; inputProps { captions: true } = labels version */}
    <Composition id="VasaShort" component={Vasa} durationInFrames={VASA_FRAMES} fps={60} width={1080} height={1920} />
    {/* English channel: Leaning Tower of Pisa (2026-12-05) */}
    <Composition id="PisaShort" component={Pisa} durationInFrames={PISA_FRAMES} fps={60} width={1080} height={1920} />
    {/* English channel: Mars Climate Orbiter (2026-12-05) */}
    <Composition id="MarsShort" component={Mars} durationInFrames={MARS_FRAMES} fps={60} width={1080} height={1920} />
    {/* English channel: the microwave oven (2026-12-06) */}
    <Composition id="MicrowaveShort" component={Microwave} durationInFrames={MICROWAVE_FRAMES} fps={60} width={1080} height={1920} />
    {/* English channel: the Emu War (2026-12-06) */}
    <Composition id="EmuWarShort" component={EmuWar} durationInFrames={EMUWAR_FRAMES} fps={60} width={1080} height={1920} />
    {/* English channel: the sticky note (2026-12-06) */}
    <Composition id="StickyShort" component={Sticky} durationInFrames={STICKY_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="ManjhiShort" component={Manjhi} durationInFrames={MANJHI_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="ForestShort" component={ForestMan} durationInFrames={FOREST_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="ShakShort" component={Shakuntala} durationInFrames={SHAK_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="BargadShort" component={Bargad} durationInFrames={BARGAD_FRAMES} fps={60} width={1080} height={1920} />
    <Composition id="GadhaShort" component={Gadha} durationInFrames={GADHA_FRAMES} fps={60} width={1080} height={1920} />
  </>
);
