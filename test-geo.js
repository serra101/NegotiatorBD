const https = require('https');

https.get('https://bdapis.com/api/v1.2/divisions', (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log("Divisions:", JSON.parse(data).data[0]);
    https.get('https://bdapis.com/api/v1.2/division/dhaka', (res2) => {
      let data2 = '';
      res2.on('data', (chunk) => { data2 += chunk; });
      res2.on('end', () => {
        console.log("Dhaka District 0:", JSON.parse(data2).data[0]);
      });
    });
  });
}).on("error", (err) => {
  console.log("Error: " + err.message);
});
