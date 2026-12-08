import { policy } from "./spatial/geometry";
import type { BitAnchorId } from "./bitAnchors";

export default function BitAnchor({id,className=""}:{id:BitAnchorId;className?:string}){
  return <span data-bit-anchor={id} data-bit-zone={policy(id)} className={`bit-anchor ${className}`} aria-hidden="true"/>;
}
