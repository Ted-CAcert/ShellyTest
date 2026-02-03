const TedPromise = require("./tedpromise");
const http = require('http');

async function getMainPower() {
    const options = new URL('http://192.168.178.196/rpc');
    let tPromise = new TedPromise(); 

    let Body = {};
    //Body.jsonrpc = "2.0";
    Body.id = 1;
    //Body.src = "Teddy";
    Body.method = "EM.GetStatus";
    Body.params = { "id" : 0 };

    //options.method = "GET";
    options.method = "POST";

    const req = http.request(options.href, options, (response) => {
        let responseBody = '';

        response.on('data', (chunk) => {
            // Append the received chunk to the response body
            responseBody += chunk;
        });

        response.on('end', async () => {
//            console.log('end: ', responseBody);
            tPromise.doResolve(JSON.parse(responseBody));
        });

    });
    req.on("response", (inMsg) => {
//      console.log("req response: ", inMsg);
    });
    req.on("error", (err) => {
        console.log("getMainPower error ", err)
    });

    let Data = JSON.stringify(Body);
    // req.write(Data);
    req.end(Data);

    return tPromise.promise;
}

async function getSwitchStatus(adrSwitch, idxSwitch, strMemo) {
    const options = new URL('http://'+adrSwitch+'/rpc');
    let tPromise = new TedPromise(); 

    let Body = {};
    //Body.jsonrpc = "2.0";
    Body.id = idxSwitch;
    //Body.src = "Teddy";
    Body.method = "Switch.GetStatus";
    Body.params = { "id" : idxSwitch };

    //options.method = "GET";
    options.method = "POST";

    const req = http.request(options.href, options, (response) => {
        let responseBody = '';

        response.on('data', (chunk) => {
            // Append the received chunk to the response body
            responseBody += chunk;
        });

        response.on('end', async () => {
//            console.log('end: ', responseBody);
            let result = JSON.parse(responseBody);
            if (strMemo) result.Memo = strMemo;
            tPromise.doResolve(result);
        });

    });
    req.on("response", (inMsg) => {
//      console.log("req response: ", inMsg);
    });
    req.on("error", (err) => {
        console.log("getSwitchStatus error ", err)
    });

    let Data = JSON.stringify(Body);
    // req.write(Data);
    req.end(Data);

    return tPromise.promise;
}

async function setSwitch(adrSwitch, idxSwitch, newState, strMemo) {
    const options = new URL('http://'+adrSwitch+'/rpc');
    let tPromise = new TedPromise(); 

    if (!newState) newState = false;
    let Body = {};
    //Body.jsonrpc = "2.0";
    Body.id = idxSwitch;
    //Body.src = "Teddy";
    Body.method = "Switch.Set";
    Body.params = { "id" : idxSwitch, "on": newState };

    //options.method = "GET";
    options.method = "POST";

    const req = http.request(options.href, options, (response) => {
        let responseBody = '';

        response.on('data', (chunk) => {
            // Append the received chunk to the response body
            responseBody += chunk;
        });

        response.on('end', async () => {
            console.log('setSwitch result: ', responseBody);
            let result = JSON.parse(responseBody);
            if (strMemo) result.Memo = strMemo;
            tPromise.doResolve(result);
        });

    });
    req.on("response", (inMsg) => {
//      console.log("req response: ", inMsg);
    });
    req.on("error", (err) => {
        console.log("setSwitch error ", err)
    });

    let Data = JSON.stringify(Body);
    // req.write(Data);
    req.end(Data);

    return tPromise.promise;
}

let lastSwitchTime;
let histMainPower = [];
let counter = 70;

async function MainLoop() {
    try {
        let curTime = new Date();
        let strDate = "" + (curTime.getHours()>9?curTime.getHours():"0"+curTime.getHours())+ 
                      ":"+(curTime.getMinutes() > 9 ? curTime.getMinutes() : "0"+curTime.getMinutes())+
                      ":"+(curTime.getSeconds() > 9 ? curTime.getSeconds() : "0"+curTime.getSeconds())+" ";
        counter++;
        if (lastSwitchTime && lastSwitchTime > Date.now() - 60000) {
            // Max. one switch per 60 Seconds...
            return;
        }
        let mainStatus = await getMainPower();
        histMainPower.push(mainStatus.result.total_act_power);
        if (histMainPower.length > 4) {
            histMainPower.shift();
        }

        let avg = 0;
        histMainPower.forEach((val) => { avg += val; });
        avg = avg / histMainPower.length;
        //avg = 50-(counter % 100); // Test
//        console.log(strDate+"Cur: ", mainStatus.result.total_act_power, ", Avg: ", avg);

        let prmArray = [];
        prmArray.push(getSwitchStatus("192.168.178.53", 0, "Laptop"));
        prmArray.push(getSwitchStatus("192.168.178.53", 1, "Batterie"));
        prmArray.push(getSwitchStatus("192.168.178.53", 2, "Powerbank"));
        //prmArray.push(getSwitchStatus("192.168.178.53", 3, "Switch 4"));

        let switchArray = await Promise.all(prmArray);

        if ( avg > 40 ) {
            // High power consumption, try to switch off something
            switchArray.forEach((elm) => {
                if (elm.Memo=="Batterie" && elm.result.output) {
                    console.log(strDate+"Switching off "+elm.Memo);
                    setSwitch("192.168.178.53", 1, false);
                    lastSwitchTime = Date.now();
                }
            });
        } else if (avg < -40) {
            // Excess power available, try to switch on something
            switchArray.forEach((elm) => {
                if (elm.Memo=="Batterie" && !elm.result.output) {
                    console.log(strDate+"Switching on "+elm.Memo);
                    setSwitch("192.168.178.53", 1, true);
                    lastSwitchTime = Date.now();
                }
            });
        }
    } catch (error) {
        console.error(error);
    }
}

setInterval(MainLoop, 5000);
setTimeout(MainLoop);
