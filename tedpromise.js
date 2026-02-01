"use strict"
/* Irgendwie hat es nicht geklappt TedPromise als Kind von Promise zu implementieren.
   Es kam (nicht immer, aber meistens) eine Fehlermeldung "Promise resolve or reject function is not callable"
   Ich vermute es liegt an der Verwendung mit dem await-Konstrukt...
*/
class TedPromise /*extends Promise*/ {
    #myPromise;
    #myResolver;
    #myRejector;
    constructor() {
/*        let tmpResolve;
        let tmpReject;
        super((resolve, reject) => { tmpResolve = resolve; tmpReject = reject; });
        this.#myResolver = tmpResolve;
        this.#myRejector = tmpReject;*/

        let p = Promise.withResolvers();
        this.#myPromise = p.promise;
        this.#myResolver = p.resolve;
        this.#myRejector = p.reject;
    }

    get promise() { return this.#myPromise; }
    doResolve(value) { return this.#myResolver(value); }
    doReject(reason) { return this.#myRejector(reason); }
    then(onFulfilled, onRejected) { return this.#myPromise.then(onFulfilled, onRejected); }
    finally(onFinally) { return this.#myPromise.finally(onFinally); }
    catch(onRejected) { return this.#myPromise.catch(onRejected); }
}

// CommonJS-xport
module.exports = TedPromise;

// Alternative: ES6-Export
//export default TedPromise;