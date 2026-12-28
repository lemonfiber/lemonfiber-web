import { mount } from "svelte";
import App from "./App.svelte";
import {
  authenticatorOf,
  fetching,
  sending,
  subscriberOf,
} from "./api/browser";
import worker from "./waking?worker&url";
import "./app.css";

const target = document.querySelector("#app");

if (target === null) throw new Error("the page has no #app to mount into");

export default mount(App, {
  target,
  props: {
    at: globalThis.location.origin,
    store: globalThis.sessionStorage,
    sending,
    fetching,
    authenticating: authenticatorOf(globalThis.navigator.credentials),
    subscribing: subscriberOf(globalThis.navigator.serviceWorker, worker),
    reloading: () => {
      globalThis.location.reload();
    },
  },
});
