// Yaw and elevation of each product shot, in radians. These camera
// settings never feed the face tracker or change the geometry of a pair.
const shots: Record<number, [number, number][]> = {
  11: [[.613,.276],[.618,.28],[.63,.293]],
  13: [[0,.229],[.679,.292]],
  16: [[0,.246],[.68,.326]],
  18: [[0,.189],[.526,.247],[.54,.26]],
  19: [[0,.291],[.642,.348]],
  33: [[0,.202],[.555,.279]],
};

export function shot(id:number, photo=0): [number,number] {
  return shots[id]?.[photo] ?? [.49,.19];
}

export function frontPitch(id?:number) {
  return id && id!==11 ? shots[id]?.[0][1] ?? 0 : 0;
}

export function isCalibrated(id:number) {
  return shots[id] !== undefined;
}

// The tabletop shots are taken at a rake. Ease out this tilt at a pure
// front, side or rear view. It never rotates the try-on.
const rake:Partial<Record<number,number>>={11:.218,13:.224,16:.266,18:.167,19:.21,33:.167};
export function shotRoll(id:number|undefined, yaw:number) {
  return id ? (rake[id] ?? 0)*Math.sin(yaw*2) : 0;
}
