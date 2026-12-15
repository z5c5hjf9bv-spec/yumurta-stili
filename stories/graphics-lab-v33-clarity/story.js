import * as base from '../graphics-lab-v32-models/story.js';
import {quality33Look} from '../../engine/src/quality33.js';
export const NAME='graphics-lab-v33-clarity',DUR=base.DUR,FPS=base.FPS,CUES=base.CUES;
export const setup=base.setup;
export function frame(t,ctx){return quality33Look(base.frame(t,ctx));}
