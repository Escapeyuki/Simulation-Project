

const ROWS = 35, COLS = 70;
const NUM_FLOWERS = 25;
const BOUND = 1100;
const G = 0.08;
const DRAG_C = 0.995;
const BUOYANCY = 0.002;

let movers = [];
let windOffset = 0;


class Mover {
  constructor() {
    this.pos = createVector(
      random(-BOUND * 0.8, BOUND * 0.8),
      random(-BOUND * 0.8, BOUND * 0.8),
      random(-300, 300)
    );
    this.vel = createVector(
      random(-0.6, 0.6),
      random(-0.6, 0.6),
      random(-0.2, 0.2)
    );
    this.acc   = createVector(0, 0, 0);
    this.mass  = random(0.6, 2.0);

    // angular motion — spin around Z axis
    this.angle    = random(360);
    this.angleVel = random(-0.4, 0.4);
    this.angleAcc = 0;

    this.params = randomParams();
  }

  
  applyForce(force) {
    let f = p5.Vector.div(force, this.mass);
    this.acc.add(f);
  }

  
  update() {
    this.vel.add(this.acc);
    this.vel.mult(DRAG_C);   
    this.vel.limit(3.2);
    this.pos.add(this.vel);

    this.angleVel += this.angleAcc;
    this.angleVel *= 0.98;
    this.angle += this.angleVel;

    
    this.acc.set(0, 0, 0);
    this.angleAcc = 0;
  }

  // Toroidal wrap — flowers re-enter on the opposite side
  wrap() {
    if (this.pos.x >  BOUND) this.pos.x = -BOUND;
    if (this.pos.x < -BOUND) this.pos.x =  BOUND;
    if (this.pos.y >  BOUND) this.pos.y = -BOUND;
    if (this.pos.y < -BOUND) this.pos.y =  BOUND;
    if (this.pos.z >  400)   this.pos.z = -400;
    if (this.pos.z < -400)   this.pos.z =  400;
  }

  draw() {
    push();
    translate(this.pos.x, this.pos.y, this.pos.z);
    rotateX(60);
    rotateZ(this.angle);
    scale(this.params.scale);
    drawFlower(this.params);
    pop();
  }
}


function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  colorMode(HSB, 360, 100, 100);
  angleMode(DEGREES);
  noStroke();

  for (let i = 0; i < NUM_FLOWERS; i++) {
    movers.push(new Mover());
  }
}


function draw() {
  clear();
  background(220, 25, 7);
  orbitControl(4, 4);

  
  let gravity = createVector(0, G, 0);

  
  let wx = map(noise(windOffset), 0, 1, -0.04, 0.04);
  let wy = map(noise(windOffset + 100), 0, 1, -0.04, 0.04);
  let wz = map(noise(windOffset + 200), 0, 1, -0.04, 0.004)
  let wind = createVector(wx, wy, wz);
  windOffset += 0.003;

  
  let buoyancy = createVector(0, -BUOYANCY, 0);

  for (let m of movers) {
    
    m.applyForce(p5.Vector.mult(gravity, m.mass));

    
    m.applyForce(wind);
    m.applyForce(buoyancy);

    
    let turb = createVector(
      map(noise(m.pos.x * 0.001, frameCount * 0.005),      0, 1, -0.03, 0.03),
      map(noise(m.pos.y * 0.001, frameCount * 0.005 + 50),  0, 1, -0.03, 0.02),
      map(noise(m.pos.z * 0.001, frameCount * 0.005 + 99),  0, 1, -0.01, 0.01)
    );
    m.applyForce(turb);

    m.update();
    m.wrap();
    m.draw();
  }
}


function randomParams() {
  return {
    pNum:    random(2, 12),
    fD:      random(20, 100),
    pLen:    random(20, 160),
    pSharp:  random(0.1, 4.0),
    fHeight: random(80, 420),
    curve1:  random(0.2, 2.8),
    curve2:  random(0.05, 0.7),
    b:       random(0, 3.5),
    bNum:    random(0, 15),
    hue:     random(0, 360),
    scale:   random(0.5, 1.3),
  };
}


function drawFlower(fl) {
  let v = [];
  for (let theta = 0; theta < ROWS; theta++) {
    v.push([]);
    for (let phi = 0; phi < COLS; phi++) {
      let r = (fl.pLen * pow(abs(sin(fl.pNum / 2 * phi * 360 / COLS)), fl.pSharp) + fl.fD) * theta / ROWS;
      let x = r * cos(phi * 360 / COLS);
      let y = r * sin(phi * 360 / COLS);
      let z = vShape(fl.fHeight, r / 100, fl.curve1, fl.curve2, 1.5) - 200 +
              bumpiness(fl.b, r / 100, fl.bNum, phi * 360 / COLS);
      v[theta].push(createVector(x, y, z));
    }
  }

  for (let theta = 0; theta < v.length; theta++) {
    let sat = map(theta, 0, ROWS, 15, 95);
    let bri = map(theta, 0, ROWS, 100, 55);
    fill(fl.hue, sat, bri);

    for (let phi = 0; phi < v[theta].length; phi++) {
      if (theta < v.length - 1 && phi < v[theta].length - 1) {
        beginShape();
        vertex(v[theta][phi].x,     v[theta][phi].y,     v[theta][phi].z);
        vertex(v[theta+1][phi].x,   v[theta+1][phi].y,   v[theta+1][phi].z);
        vertex(v[theta+1][phi+1].x, v[theta+1][phi+1].y, v[theta+1][phi+1].z);
        vertex(v[theta][phi+1].x,   v[theta][phi+1].y,   v[theta][phi+1].z);
        endShape(CLOSE);
      } else if (theta < v.length - 1 && phi === v[theta].length - 1) {
        beginShape();
        vertex(v[theta][phi].x,   v[theta][phi].y,   v[theta][phi].z);
        vertex(v[theta][0].x,     v[theta][0].y,     v[theta][0].z);
        vertex(v[theta+1][0].x,   v[theta+1][0].y,   v[theta+1][0].z);
        vertex(v[theta+1][phi].x, v[theta+1][phi].y, v[theta+1][phi].z);
        endShape(CLOSE);
      }
    }
  }
}


function vShape(A, r, a, b, c) {
  return A * pow(Math.E, -b * pow(abs(r), c)) * pow(abs(r), a);
}
function bumpiness(A, r, f, angle) {
  return 1 + A * pow(r, 2) * sin(f * angle);
}


function keyPressed() {
  if (key === 'r' || key === 'R') {
    movers = [];
    for (let i = 0; i < NUM_FLOWERS; i++) movers.push(new Mover());
  }
}
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
