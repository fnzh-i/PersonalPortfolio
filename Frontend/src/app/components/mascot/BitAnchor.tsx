import type { BitAnchorId } from "./bitAnchors";

export default function BitAnchor({id,className=""}:{id:BitAnchorId;className?:string}){
  return <span data-bit-anchor={id} className={`bit-anchor ${className}`} aria-hidden="true"/>;
}
