import { mount } from "svelte";
import App from "./App.svelte";
import "./app.css";

const target = document.getElementById("app");
if (!target) throw new Error("Expected an #app mount target");
// Drop the prerendered HTML for crawlers so the app doesn't render next to it.
target.replaceChildren();
mount(App, { target });
