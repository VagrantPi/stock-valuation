/** 三個年代的街景，街上版和飛船版共用。座標：寬 360、地面在 y=132。 */
import { NEW } from "./bubble-new.js";
export const SKY = (a, b) => `<defs><linearGradient id="k-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect y="-150" width="360" height="500" fill="url(#k-sky)"/>`;
const win = (list, w = 7, h = 10) => `<g fill="#F2B84B">${list.map(([x, y]) => `<path d="M${x} ${y}h${w}v${h}h${-w}z"/>`).join("")}</g>`;
const SHIP = `<path d="M70 26C150-22 330-20 420 14c-60 34-250 44-350 12z" fill="#2B343B"/><path d="M70 26c110 14 250 10 350-12-60 34-250 44-350 12z" fill="#1A2126"/><path d="M196 38h70l-9 15h-52z" fill="#14191D"/>${win([[210, 42], [224, 42], [238, 42]], 6, 5)}${win([[150, 20], [176, 21], [202, 21], [228, 21], [254, 20], [280, 18]], 4, 4)}`;
export const ROAD = `<path d="M0 132h360v218H0z" fill="#8B8574"/><path d="M0 132h360v7H0z" fill="#6C6758"/><path d="M0 170h360M0 214h360M0 268h360" stroke="#7B7565" stroke-width="2"/>`;
const TONE = [["#46545D", "#CDBE9C"], ["#3C4850", "#B9A986"], ["#4A5358", "#C8B796"]];
/** 只有遠處的建築。 */
export const LAND = [
  () => `<path d="M0 74l26-28 26 28v62H0zM52 82h12v-9h9v-9h22v9h9v9h10v54H52zM250 80l30-34 30 34v56h-60zM310 78h9V67h9v-9h20v9h12v69h-50z" fill="#232C33"/><path d="M114 88l24-24 24 24v48h-48zM162 92h11v-9h9v-8h20v8h9v9h11v44h-60zM222 94l14-16 14 16v42h-28z" fill="#33404A"/>${win([[14, 84], [32, 84], [74, 90], [270, 88], [290, 88], [328, 82], [132, 96], [186, 98]])}`,
  () => `<path d="M0-110h58v246H0zM300-150h60v286h-60z" fill="#161C20"/><path d="M58-30h40v166H58zM262-60h38v196h-38z" fill="#242E35"/><path d="M98 60h26v76H98zM236 52h26v84h-26z" fill="#36434C"/><path d="M124 74h112v62H124z" fill="#4A5862"/><path d="M118 76l62-26 62 26z" fill="#5A6973"/><path d="M130 80h9v54h-9zM150 80h9v54h-9zM170 80h9v54h-9zM190 80h9v54h-9zM210 80h9v54h-9zM226 80h7v54h-7z" fill="#2B363D"/>${win([[10, 18], [28, 18], [10, 44], [28, 44], [10, 70], [28, 96], [312, 14], [332, 14], [332, 44], [312, 70], [332, 98], [68, 40], [82, 66], [272, 38], [284, 66], [272, 92], [12, -80], [30, -52], [12, -20], [314, -120], [334, -90], [314, -52], [334, -24], [272, -36], [70, -8]])}`,
  () => `<path d="M120 70h52v66h-52zM176 46h44v90h-44zM224 78h40v58h-40zM268-50h46v186h-46zM318 62h42v74h-42z" fill="#2A343A"/>${win([[184, 56], [202, 56], [184, 78], [202, 100], [278, 42], [296, 42], [278, 66], [296, 90], [130, 82], [150, 100], [328, 76], [278, -34], [296, -12], [278, 14]])}<path d="M110 0h250v26H110z" fill="#12171A"/><path d="M110 26h250v5H110z" fill="#3A464D"/><path d="M196 31h18v105h-18zM326 31h18v105h-18z" fill="#1B2226"/><path d="M0 34h112v102H0z" fill="#1A2125"/><path d="M0 34h112v9H0z" fill="#3A464D"/><path d="M12 64h84v72H12z" fill="#F2D08A"/><text x="54" y="58" text-anchor="middle" class="k-sta">${NEW["NK-sta"]}</text>`];
export const sky = (no) => SKY(...TONE[no]);
/** 街上版的完整背景。 */
export const BACK = [
  () => sky(0) + `<g transform="translate(-110 -62) scale(1.55)">${SHIP}</g>` + LAND[0]() + ROAD,
  () => sky(1) + LAND[1]() + `<g transform="translate(-20 -92) scale(.95)" opacity=".9">${SHIP}</g>` + ROAD,
  () => sky(2) + LAND[2]() + ROAD];
