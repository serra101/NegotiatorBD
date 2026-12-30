const bdGeo = require('bd-geo-info');
async function test() {
  const d = await bdGeo.getDistricts('1');
  console.log("Dist 1:", d[0]);
  const u = await bdGeo.getUpazilas(d[0].value);
  console.log("Upazila:", u[0]);
  const p = await bdGeo.getPostCodes(d[0].value);
  console.log("PostCode Dist:", p ? p[0] : null);
  const p2 = await bdGeo.getPostCodes(u[0].value);
  console.log("PostCode Upazila:", p2 ? p2[0] : null);
}
test();
