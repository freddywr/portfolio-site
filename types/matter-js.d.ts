/** Only the parts of Matter (the physics library, matter-js 0.20.0) that components/pit.ts uses. It ships without types of its own. */
declare module "matter-js" {
  export type Vector = { x: number; y: number };
  export type Body = {
    position: Vector;
    velocity: Vector;
    angle: number;
    bounds: { min: Vector; max: Vector };
  };
  export type Constraint = { pointA: Vector };
  export type Engine = { world: World };
  type World = { readonly world: unique symbol };
  type Options = {
    isStatic?: boolean;
    friction?: number;
    frictionAir?: number;
    restitution?: number;
    density?: number;
    angle?: number;
    chamfer?: { radius: number };
  };

  const Matter: {
    Engine: {
      create(options: { gravity: Vector & { scale: number }; enableSleeping: boolean }): Engine;
      update(engine: Engine, ms: number): void;
    };
    Bodies: {
      rectangle(x: number, y: number, width: number, height: number, options?: Options): Body;
      trapezoid(x: number, y: number, width: number, height: number, slope: number, options?: Options): Body;
    };
    Body: {
      setPosition(body: Body, to: Vector): void;
      setVelocity(body: Body, to: Vector): void;
      setAngularVelocity(body: Body, to: number): void;
    };
    Composite: {
      add(world: World, things: Body | Constraint | (Body | Constraint)[]): void;
      remove(world: World, thing: Body | Constraint): void;
    };
    Constraint: {
      create(options: { pointA: Vector; bodyB: Body; pointB: Vector; stiffness: number; damping: number; length: number }): Constraint;
    };
    Sleeping: { set(body: Body, asleep: boolean): void };
  };
  export default Matter;
}
