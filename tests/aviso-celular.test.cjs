const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('styles.css','utf8');
const script=html.match(/<script>\s*\/\* Identifica celulares[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g,'');
function phone(ua,mobile,width,height=850,maxTouchPoints=0){
 const classes=new Set();
 vm.runInNewContext(script,{navigator:{userAgent:ua,userAgentData:mobile===undefined?undefined:{mobile},maxTouchPoints},innerWidth:width,innerHeight:height,document:{documentElement:{classList:{add:c=>classes.add(c)}}}});
 return classes.has('orbitar-phone');
}
const edge='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 Edg/159.0.0.0';
test('Edge desktop remains available with side panel, split screen or zoom',()=>{
 for(const w of [1920,1280,1024,1023,980,800,480,320])assert.equal(phone(edge,false,w),false);
 assert.equal(phone(edge,undefined,600,850,10),false);
});
test('Android and iPhone show notice independently of orientation',()=>{
 const android='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/159.0.0.0 Mobile Safari/537.36';
 const iphone='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1';
 for(const w of [390,932,1100]){assert.equal(phone(android,true,w),true);assert.equal(phone(android,undefined,w),true);assert.equal(phone(iphone,undefined,w),true)}
});
test('tablets and desktop browsers without client hints are not classified by viewport alone',()=>{
 assert.equal(phone('Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) Mobile Safari',true,820),false);
 assert.equal(phone('Mozilla/5.0 (Linux; Android 14; Tablet) Safari',false,800),false);
 assert.equal(phone('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18 Safari',undefined,500,700,5),false);
});
test('mobile-only gate precedes styles and desktop layout remains available below 1024px',()=>{
 assert.ok(html.indexOf('Identifica celulares')<html.indexOf('href="styles.css"'));
 assert.match(css,/#small\{display:none\}/);
 assert.match(css,/:root\.orbitar-phone body>:not\(#small\)\{display:none!important\}/);
 assert.match(css,/:root\.orbitar-phone #small\{display:grid/);
 assert.doesNotMatch(css,/@media\(max-width:1023px\)\{(?:#desktop|\.floating-settings|#window-tray)/);
 assert.match(css,/@media screen\{\s*html,body\{height:100%;overflow:hidden\}/);
 assert.match(css,/@media screen and \(max-width:1023px\)\{\s*#workspace\{padding:/);
});
