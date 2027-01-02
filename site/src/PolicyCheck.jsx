import React from 'react';
import { policyVersion } from './shop-policy.mjs';
import './policies.css';

export default function PolicyCheck(){
  return <div className="policy-check">
    <label className="policy-check-label">
      <input type="checkbox" required name="policyVersion" value={policyVersion} autoComplete="off"/>
      <span>I’ve read and agree to the EFItrix Shop Policies. <small>Required</small></span>
    </label>
    <div className="policy-inline">
      <a href="/shop-policies" target="_blank" rel="noreferrer">Read Shop Policies ↗</a>
      <a href="/privacy" target="_blank" rel="noreferrer">Privacy policy ↗</a>
    </div>
  </div>;
}
