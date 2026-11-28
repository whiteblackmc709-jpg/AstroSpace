import assert from "node:assert/strict";
import { resolveCameraClip } from "../assets/camera-collision.js";

class Vector3 {
  constructor(x=0,y=0,z=0){this.set(x,y,z);}
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this;}
  sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this;}
  length(){return Math.hypot(this.x,this.y,this.z);}
  multiplyScalar(n){this.x*=n;this.y*=n;this.z*=n;return this;}
  addScaledVector(v,n){this.x+=v.x*n;this.y+=v.y*n;this.z+=v.z*n;return this;}
}
const origin=new Vector3(0,2,0);
const desired=new Vector3(0,5,10);
const out=new Vector3();
const direction=new Vector3();
const hits=[];
let lastNear=null,lastFar=null,lastHits=null;
const raycaster={
  near:0,far:Infinity,
  set(originValue,directionValue){this.origin=originValue;this.direction=directionValue;},
  intersectObject(object,recursive,target){
    lastHits=target;
    target.length=0;
    if(object.blocked)target.push({distance:4.25,object});
    return target;
  }
};
const terrain={blocked:true};
const clipped=resolveCameraClip(raycaster,terrain,origin,desired,out,direction,hits,0.5,0.75);
assert.equal(clipped,true,"An obstruction between the avatar and camera must shorten the boom arm.");
assert.equal(lastHits,hits,"The caller-owned intersection array must be reused.");
assert.ok(Math.abs(out.z-3.588)<0.015);
assert.ok(out.y>2 && out.y<3.2);
assert.ok(Math.abs(raycaster.far-Math.hypot(3,10))<1e-9);

terrain.blocked=false;
const unclipped=resolveCameraClip(raycaster,terrain,origin,desired,out,direction,hits,0.5,0.75);
assert.equal(unclipped,false);
assert.deepEqual([out.x,out.y,out.z],[0,5,10],"An empty ray must preserve the requested camera position.");

const invalid=resolveCameraClip(null,terrain,origin,desired,out,direction,hits);
assert.equal(invalid,false);
assert.deepEqual([out.x,out.y,out.z],[0,5,10]);
console.log("Camera collision contract: PASS — terrain ray clamp, clearance, stable no-hit path and reused scratch/intersection buffers.");
