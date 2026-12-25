// Original vector product illustrations and storefront scene.
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname,'..','public','images');
fs.mkdirSync(dir,{recursive:true});
const defs = `
<defs>
 <linearGradient id="wall" x2=".85" y2="1"><stop stop-color="#f8e8ce"/><stop offset="1" stop-color="#c6a889"/></linearGradient>
 <linearGradient id="metal" x1="0" x2="1" y1=".15" y2=".7"><stop stop-color="#353b32"/><stop offset=".25" stop-color="#75806a"/><stop offset=".52" stop-color="#535f4d"/><stop offset="1" stop-color="#262e25"/></linearGradient>
 <linearGradient id="clay" x1="0" x2="1" y1=".1" y2=".3"><stop stop-color="#9e5039"/><stop offset=".22" stop-color="#c87855"/><stop offset=".48" stop-color="#dc956f"/><stop offset=".82" stop-color="#b75e42"/><stop offset="1" stop-color="#87442f"/></linearGradient>
 <linearGradient id="linen" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#f1ddbb"/><stop offset=".5" stop-color="#d3b58a"/><stop offset="1" stop-color="#a58b68"/></linearGradient>
 <linearGradient id="wood" x1="0" x2="1" y1=".1" y2=".8"><stop stop-color="#dfb780"/><stop offset=".45" stop-color="#b67f48"/><stop offset="1" stop-color="#80542f"/></linearGradient>
 <linearGradient id="cream" x1="0" x2="1" y1=".15" y2=".4"><stop stop-color="#a18b70"/><stop offset=".22" stop-color="#d7c5a4"/><stop offset=".55" stop-color="#efe0bc"/><stop offset="1" stop-color="#b39a78"/></linearGradient>
 <linearGradient id="dark" x1="0" x2="1" y1="0" y2=".7"><stop stop-color="#343e3a"/><stop offset=".45" stop-color="#68766b"/><stop offset="1" stop-color="#303933"/></linearGradient>
 <pattern id="weave" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 1H7 M0 4H7" stroke="#785e40" stroke-opacity=".26" stroke-width="1"/><path d="M2 0V7 M5 0V7" stroke="#fff2d4" stroke-opacity=".35" stroke-width="1"/></pattern>
 <pattern id="basket" width="24" height="12" patternUnits="userSpaceOnUse"><path d="M0 2 Q6 7 12 2 T24 2 M-12 8 Q-6 13 0 8 T12 8 T24 8 T36 8" fill="none" stroke="#82572f" stroke-width="2.5" opacity=".6"/><path d="M0 0 Q6 5 12 0 T24 0" fill="none" stroke="#f1d095" stroke-width="2"/></pattern>
 <filter id="blur"><feGaussianBlur stdDeviation="11"/></filter>
 <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".68" numOctaves="3" stitchTiles="stitch"/></filter>
</defs>`;
const grain = '<rect width="100%" height="100%" filter="url(#grain)" opacity=".075" style="mix-blend-mode:multiply" pointer-events="none"/>';
const lamp = `<path d="M180 264 C192 250 226 252 240 263 L245 277 Q213 288 176 277Z" fill="url(#metal)"/><path d="M210 264 C206 230 210 189 223 153" fill="none" stroke="#303b30" stroke-width="13"/><path d="M207 260 C205 220 214 173 222 155" fill="none" stroke="#88917a" stroke-width="3" opacity=".7"/><path d="M151 151 Q155 98 211 90 Q259 92 277 150 Q215 170 151 151Z" fill="url(#metal)"/><ellipse cx="214" cy="150" rx="63" ry="10" fill="#343b2c"/><ellipse cx="214" cy="151" rx="53" ry="6" fill="#e5c893"/><path d="M163 138 Q176 102 212 98" fill="none" stroke="#a0a58b" stroke-width="3" opacity=".55"/>`;
const vase = `<path d="M184 101 Q187 124 171 145 C147 172 139 205 154 245 Q167 276 209 281 Q252 278 266 248 C285 211 273 171 249 145 Q235 126 238 101Z" fill="url(#clay)"/><ellipse cx="211" cy="101" rx="27" ry="8" fill="#9b5038"/><ellipse cx="211" cy="101" rx="20" ry="4.5" fill="#603a2c"/><path d="M162 194 Q154 229 174 252" fill="none" stroke="#edaa82" stroke-width="3" opacity=".5"/>`;
const cushion = `<path d="M107 111 Q132 116 148 111 Q210 101 270 112 Q292 119 307 109 Q303 137 307 158 Q316 213 303 258 Q299 275 306 286 Q276 282 251 286 Q191 295 139 283 Q119 279 105 286 Q110 261 105 242 Q94 188 106 145 Q110 126 107 111Z" fill="url(#linen)"/><path d="M107 111 Q132 116 148 111 Q210 101 270 112 Q292 119 307 109 Q303 137 307 158 Q316 213 303 258 Q299 275 306 286 Q276 282 251 286 Q191 295 139 283 Q119 279 105 286 Q110 261 105 242 Q94 188 106 145 Q110 126 107 111Z" fill="url(#weave)" opacity=".8"/><path d="M115 122 Q205 111 298 121 M115 276 Q210 286 298 276" fill="none" stroke="#ad916b" stroke-width="2"/>`;
const table = `<path d="M133 171 L146 281 Q153 286 161 279 L165 173 M249 170 L259 280 Q266 286 274 280 L278 170 M194 174 L190 298 Q198 303 205 298 L216 174" fill="url(#wood)"/><ellipse cx="209" cy="160" rx="91" ry="26" fill="#895d37"/><path d="M118 151 L118 162 Q130 187 207 190 Q282 188 300 163 L300 151Z" fill="url(#wood)"/><ellipse cx="209" cy="150" rx="91" ry="26" fill="#d4a66d"/><path d="M129 150 Q207 128 287 150 M143 157 Q209 139 277 158 M160 163 Q217 152 258 164" fill="none" stroke="#a57546" opacity=".45" stroke-width="2"/>`;
const mug = `<path d="M253 152 C310 133 314 216 258 221 L253 205 C291 204 291 158 259 166Z" fill="url(#cream)"/><path d="M136 143 L145 240 Q150 260 203 263 Q247 262 260 241 L269 143Z" fill="url(#cream)"/><ellipse cx="202" cy="143" rx="66" ry="16" fill="#d3bd94"/><ellipse cx="202" cy="143" rx="57" ry="11" fill="#8c775a"/><path d="M153 180 Q198 194 252 180 M155 200 Q202 214 250 201" fill="none" stroke="#a48e6c" opacity=".4"/>`;
const hamper = `<path d="M135 170 Q116 104 145 106 Q168 108 173 151 M247 149 Q254 103 277 108 Q301 114 283 172" fill="none" stroke="#a57540" stroke-width="12"/><path d="M125 158 Q127 223 147 258 Q206 286 267 258 Q290 218 295 158Z" fill="url(#wood)"/><path d="M125 158 Q127 223 147 258 Q206 286 267 258 Q290 218 295 158Z" fill="url(#basket)"/><ellipse cx="210" cy="158" rx="85" ry="21" fill="#a77743"/><ellipse cx="210" cy="157" rx="73" ry="15" fill="#715033"/><path d="M126 158 Q207 195 294 158" fill="none" stroke="#dfb677" stroke-width="7"/>`;
const pendant = `<path d="M210 0 V96" stroke="#333c36" stroke-width="5"/><path d="M199 94 Q210 88 222 94 L225 110 H196Z" fill="url(#dark)"/><path d="M130 193 Q136 112 207 106 Q278 110 291 193 Q216 213 130 193Z" fill="url(#dark)"/><ellipse cx="210" cy="193" rx="81" ry="14" fill="#42483b"/><ellipse cx="210" cy="195" rx="69" ry="9" fill="#e1c895"/>`;
const throwArt = `<path d="M120 125 Q201 105 276 121 L300 245 Q273 263 235 258 L127 268 Q110 264 105 251Z" fill="url(#cream)"/><path d="M120 125 Q201 105 276 121 L300 245 Q273 263 235 258 L127 268 Q110 264 105 251Z" fill="url(#weave)"/><path d="M116 150 Q204 129 281 144 M112 173 Q198 151 285 168 M110 197 Q198 175 290 191 M108 221 Q198 199 295 215" stroke="#a88c6b" stroke-width="5" opacity=".65" fill="none"/>${Array.from({length:24},(_,i)=>`<path d="M${112+i*7} 250 l3 20" stroke="#b79d7b" stroke-width="3"/>`).join('')}`;
const products = [
 ['arc-table-lamp','#e3dfd1','#c7c5ae',lamp],['terra-vase','#ead8c9','#d6b6a0',vase],
 ['linen-cushion','#e8dfcc','#cfc0a4',cushion],['oak-side-table','#e3ded2','#c4b9a6',table],
 ['stoneware-mug','#e3e0d3','#bfbca9',mug],['woven-basket','#e9dcc7','#cbb696',hamper],
 ['dome-pendant','#dce1d8','#b6c1b3',pendant],['knit-throw','#e6ddd2','#c6b5a4',throwArt]
];
for (const [slug,top,bottom,art] of products) {
 const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 340">${defs}<defs><linearGradient id="bg" x2=".85" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="420" height="340" fill="url(#bg)"/><path d="M0 267 Q210 258 420 267 V340 H0Z" fill="#fff" opacity=".12"/><ellipse cx="215" cy="286" rx="100" ry="13" fill="#554536" opacity=".25" filter="url(#blur)"/>${art}${grain}</svg>`;
 fs.writeFileSync(path.join(dir,slug+'.svg'),svg);
}
const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 510" preserveAspectRatio="xMidYMid slice">${defs}
<rect width="760" height="510" fill="url(#wall)"/>
<path d="M0 0 H180 L490 360 H315Z M225 0 H259 L590 360 H557Z" fill="#fff5db" opacity=".38"/>
<path d="M0 325 H760 V510 H0Z" fill="#c1a07d"/><path d="M0 329 H760" stroke="#a98b6e" stroke-width="3"/>
<g opacity=".22" filter="url(#blur)" fill="#66533f"><ellipse cx="432" cy="417" rx="290" ry="31"/><path d="M435 90 L628 103 650 283 451 271Z"/></g>
<g transform="translate(414 61) rotate(3 96 94)"><rect width="181" height="208" rx="2" fill="#795738"/><rect x="7" y="7" width="167" height="194" fill="#e9d5b6"/><rect x="20" y="20" width="141" height="168" fill="#cfae87"/><path d="M22 148 Q48 86 81 117 T160 96 V188 H22Z" fill="#9b7153"/><path d="M22 163 Q59 119 100 145 T160 134 V188 H22Z" fill="#765942"/><circle cx="115" cy="64" r="22" fill="#ead4ab"/></g>
<g fill="url(#wood)"><path d="M85 340 L98 471 Q105 476 113 470 L123 340Z M606 340 L620 471 Q630 477 637 469 L643 340Z M342 345 L345 463 Q354 468 363 461 L373 345Z"/><path d="M65 307 L668 307 690 327 90 339Z"/><path d="M90 339 L690 327 686 350 91 363 65 331 65 307Z"/></g>
<path d="M91 343 L680 332 M105 352 L666 340 M82 317 L662 314" stroke="#e1bb88" opacity=".55" fill="none"/>
<g transform="translate(-20 16) scale(1.05)">${lamp}</g>
<g transform="translate(267 125) scale(.67)">${vase}</g>
<g fill="none" stroke="#6c7147" stroke-width="3"><path d="M408 195 Q404 140 379 102 M410 195 Q430 143 445 122 M409 186 Q390 144 365 137"/></g>
<g fill="#78805a"><ellipse cx="380" cy="108" rx="9" ry="24" transform="rotate(-35 380 108)"/><ellipse cx="394" cy="134" rx="8" ry="21" transform="rotate(30 394 134)"/><ellipse cx="444" cy="120" rx="9" ry="23" transform="rotate(32 444 120)"/><ellipse cx="429" cy="151" rx="8" ry="20" transform="rotate(-35 429 151)"/><ellipse cx="365" cy="137" rx="8" ry="21" transform="rotate(-55 365 137)"/></g>
<g transform="translate(510 264)"><path d="M0 27 L89 21 104 31 14 39Z" fill="#e3cdae"/><path d="M14 39 L104 31 V40 L14 48Z" fill="#ab8c66"/><path d="M0 27 L14 39 V48 L0 36Z" fill="#c7a77f"/><path d="M5 14 L86 8 99 17 18 25Z" fill="#747960"/><path d="M18 25 L99 17 V25 L18 32Z" fill="#515b48"/></g>
<path d="M0 490 Q240 463 760 479 V510 H0Z" fill="#b28e6c" opacity=".5"/>${grain}</svg>`;
fs.writeFileSync(path.join(dir,'hero.svg'),hero);
