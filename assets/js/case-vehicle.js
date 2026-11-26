// Transparent vehicle sprites are composed over each vehicle's own empty stage.
// Sprite coordinates are local; placement preserves the 2752 × 1536 layout.
const vehicles = {
  belaz: {
    photo: 'assets/case-belaz-transparent.webp',
    placement: [543,281,1.027],
    wheels: [
      [0,735,525,281,337,167,'M736 729Q736 655 780 588L791 562Q835 519 913 529C982 530 1016 625 1014 705Q1014 822 947 850Q900 866 830 851Q749 844 736 729Z'],
      [1,1130,536,197,275,139,'M1157 552Q1202 525 1252 542Q1311 549 1324 640Q1339 749 1286 795Q1260 816 1191 804Q1145 795 1133 736L1158 727Z'],
      [2,425,741,245,104,167,'M429 750L575 757L575 811L636 811L636 761L660 751Q634 840 554 841Q467 848 429 750Z']
    ],
    lamps: [[405,690,13],[540,689,14],[358,597,12],[740,563,15]]
  },
  rusak: {
    photo: 'assets/case-rusak-transparent.webp',
    placement: [136,88,1.4415],
    wheels: [
      [3,638,497,201,215,147,'M641 611Q645 539 690 511Q722 490 772 504Q818 520 832 596Q844 668 791 698Q748 721 690 696Q644 677 641 611Z'],
      [4,944,502,154,194,134,'M948 604Q955 538 987 517Q1023 495 1056 512Q1090 533 1093 600Q1096 661 1066 683Q1022 710 977 676Q952 653 948 604Z'],
      [5,1088,506,129,184,124,'M1090 611Q1097 537 1125 521Q1157 501 1183 518Q1210 539 1213 603Q1213 660 1185 678Q1140 699 1107 660Z'],
      [6,421,513,189,188,147,'M425 614Q426 561 472 523L474 551L492 566L515 596L586 622L605 623Q597 689 550 696Q488 708 454 675Q432 654 425 614Z']
    ],
    lamps: [[523,508,17],[606,508,10]]
  }
};
const svgNS = 'http://www.w3.org/2000/svg';
function svg(tag, attributes = {}) {
  const element = document.createElementNS(svgNS, tag);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

export class CaseVehicleMotion {
  constructor(section, reducedMotion) {
    this.section = section;
    this.reducedMotion = reducedMotion;
    this.container = section.querySelector('.case-image');
    this.animations = new Set();
    this.root = svg('svg', {class: 'vehicle-scene', viewBox: '0 0 2752 1536', 'aria-hidden': 'true'});
    this.root.append(svg('defs'));
    this.container.append(this.root);
    this.layers = Object.fromEntries(Object.entries(vehicles).map(([id, data]) => [id, this.makeVehicle(id, data)]));
    this.current = 'belaz';
    this.layers.rusak.group.style.display = 'none';
    const resize = () => {
      const mobile = matchMedia('(max-width: 640px)').matches;
      const height = mobile ? 480 : Math.max(this.container.clientHeight, this.container.clientWidth * 1536 / 2752);
      this.root.style.width = `${height * 2752 / 1536}px`;
      this.root.style.height = `${height}px`;
      this.root.style.top = mobile ? '280px' : `${(this.container.clientHeight - height) / 2}px`;
    };
    this.resizeObserver = new ResizeObserver(resize);
    this.resizeObserver.observe(this.container);
    resize();
    this.ready = Promise.all(['assets/case-empty-stage.webp', 'assets/case-rusak-empty-stage.webp', ...Object.values(vehicles).flatMap(v => [v.photo, ...v.wheels.map(([number]) => 'assets/wheel-roll-' + number + '.png')])].map(src => {
      const image = new Image(); image.src = src; return image.decode();
    })).then(() => { section.classList.add('has-vehicle-motion'); });
    reducedMotion.addEventListener('change', event => {
      if (event.matches) {
        this.finishDrive?.();
        this.animations.forEach(animation => animation.finish());
      }
    });
  }
  makeVehicle(id, data) {
    const defs = this.root.querySelector('defs');
    const group = svg('g', {class: `case-vehicle vehicle-${id}`});
    const shadow = svg('ellipse', {cx: 1410, cy: id === 'belaz' ? 1140 : 1080, rx: 530, ry: 40, fill: '#171329', opacity: '.22', class: 'vehicle-shadow'});
    const [x,y,scale] = data.placement;
    const sprite = svg('g', {transform:`translate(${x} ${y}) scale(${scale})`});
    const photo = attributes => svg('image', {href:data.photo,width:1678,height:937,...attributes});
    sprite.append(photo());
    group.append(shadow, sprite);
    const wheels = data.wheels.map(([number, x, y, width, height, radius, outline]) => {
      const clipId = id + '-rolling-' + number;
      const clip = svg('clipPath', {id: clipId});
      clip.append(svg('path', {d: outline}));
      defs.append(clip);
      const footprint = svg('g', {'clip-path': 'url(#' + clipId + ')'});
      const viewport = svg('svg', {x, y, width, height, overflow: 'hidden'});
      const strip = svg('image', {href: 'assets/wheel-roll-' + number + '.png', width: width * 16, height});
      viewport.append(strip);
      footprint.append(viewport);
      sprite.append(footprint);
      return {strip, width, radius, pitch: 2 * Math.PI / (id === 'belaz' ? 32 : 28)};
    });
    const lamps = svg('g', {class: 'vehicle-lamps', opacity: 0});
    data.lamps.forEach(([cx,cy,r]) => {
      lamps.append(svg('circle', {cx,cy,r: r*3, fill: '#fff7c5', opacity: '.35', class: 'lamp-halo'}),svg('circle', {cx,cy,r, fill: '#fffdf0'}));
    });
    sprite.append(lamps); this.root.append(group);
    return {group,wheels,lamps};
  }
  animate(element, frames, options) {
    const animation = element.animate(frames, options);
    this.animations.add(animation);
    return animation.finished.catch(() => {}).finally(() => { this.animations.delete(animation); animation.cancel(); });
  }
  async drive(id, entering) {
    await this.ready;
    const layer = this.layers[id];
    layer.group.style.display = '';
    if (this.reducedMotion.matches) {
      if (!entering) layer.group.style.display = 'none';
      else layer.group.removeAttribute('transform');
      this.section.dataset.vehicleState = entering ? 'parked' : 'leaving';
      this.current = id; return;
    }
    const duration = entering ? 2200 : 1600;
    this.section.dataset.vehicleState = entering ? 'entering' : 'leaving';
    // One displacement drives the body and every wheel. Quintic smoothstep
    // starts/ends with zero speed and acceleration, without rolling backwards.
    const distance = 2300;

    const paint = progress => {
      const travelled = distance * progress;
      layer.group.setAttribute('transform', `translate(${entering ? distance - travelled : -travelled} 0)`);
      layer.wheels.forEach(wheel => {
        const offset = entering ? travelled - distance : travelled;
        const phase = offset / (wheel.radius * wheel.pitch);
        const frame = Math.floor((phase - Math.floor(phase)) * 16);
        wheel.strip.setAttribute('x', -frame * wheel.width);
      });
    };
    await new Promise(resolve => {
      let frame;
      const started = performance.now();
      const finish = () => {
        cancelAnimationFrame(frame);
        paint(1);
        this.finishDrive = null;
        resolve();
      };
      this.finishDrive = finish;
      const tick = now => {
        const t = Math.min(1, (now - started) / duration);
        paint(t * t * t * (10 + t * (-15 + 6 * t)));
        if (t < 1) frame = requestAnimationFrame(tick);
        else finish();
      };
      paint(0);
      frame = requestAnimationFrame(tick);
    });
    if (!entering) { layer.group.style.display = 'none'; return; }
    this.current = id;
    this.section.dataset.vehicleState = 'parked';
    await this.animate(layer.lamps, [
      {opacity:0},{opacity:1,offset:.12},{opacity:0,offset:.3},
      {opacity:0,offset:.52},{opacity:1,offset:.65},{opacity:0,offset:.85},{opacity:0}
    ], {duration:700, easing:'linear'});
  }
}
