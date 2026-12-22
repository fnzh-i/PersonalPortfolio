import { notFoundHeadline } from './notFoundContent';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { emit } from './events';
export default function NotFound(){
  const [headline]=useState(()=>notFoundHeadline(Math.random()));
  useEffect(()=>{emit({type:'dialogue',trigger:'not-found'});},[]);
  return <div className="container page-heading not-found" data-bit-context="not-found"><p className="eyebrow">FN.SH / UNEXPECTED EXCEPTION</p><p className="eyebrow">404 / PAGE NOT FOUND</p><h1>{headline}</h1><p className="lede">I build software for a living. I swear.</p><div className="bit-404-anchor" data-bit-anchor="404" aria-hidden="true"/><Link className="button" to="/">RETURN TO REALITY ↗</Link><p className="eyebrow">ERROR: PAGE_NOT_FOUND</p></div>;
}
