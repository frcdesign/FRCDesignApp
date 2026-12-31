import {
    type Camera,
    Color,
    DoubleSide,
    Mesh,
    MeshBasicMaterial,
    NoBlending,
    PlaneGeometry,
    Scene,
    ShaderMaterial,
    Vector2,
    type WebGLRenderer,
    WebGLRenderTarget
} from "three";

/** The layer that what's outlined is on, besides its own. */
export const OUTLINED_LAYER = 1;
/** How thick the line is, in pixels. */
const WIDTH = 2;
/** How much of its color goes over what's outlined. */
const FILL = 0.22;

/** Draws a line around whatever is on its layer, as one shape and through what's in front of it. */
export class Outline {
    private readonly mask = new WebGLRenderTarget(1, 1, { samples: 4 });
    private readonly flat = new MeshBasicMaterial({
        color: 0xffffff,
        blending: NoBlending,
        side: DoubleSide
    });
    private readonly over: ShaderMaterial;
    private readonly quad: Mesh<PlaneGeometry, ShaderMaterial>;
    private readonly scene = new Scene();

    constructor(color: Color) {
        this.over = new ShaderMaterial({
            uniforms: {
                mask: { value: this.mask.texture },
                reach: { value: new Vector2() },
                color: { value: color }
            },
            vertexShader: `
                varying vec2 at;
                void main() {
                    at = uv;
                    gl_Position = vec4(position.xy, 0.0, 1.0);
                }`,
            fragmentShader: `
                uniform sampler2D mask;
                uniform vec2 reach;
                uniform vec3 color;
                varying vec2 at;
                void main() {
                    float inside = texture2D(mask, at).r;
                    float near = 0.0;
                    for (int i = 0; i < 12; i++) {
                        float turn = float(i) * 0.5235988;
                        vec2 way = vec2(cos(turn), sin(turn));
                        near = max(near, texture2D(mask, at + way * reach).r);
                    }
                    float alpha = max(near * (1.0 - inside), inside * ${FILL});
                    gl_FragColor = vec4(color, alpha);
                    #include <colorspace_fragment>
                }`,
            transparent: true,
            depthTest: false,
            depthWrite: false
        });
        this.quad = new Mesh(new PlaneGeometry(2, 2), this.over);
        this.quad.frustumCulled = false;
        this.scene.add(this.quad);
    }

    /** Over what was just drawn, from the same camera. */
    draw(renderer: WebGLRenderer, scene: Scene, camera: Camera): void {
        const { width, height } = renderer.getDrawingBufferSize(new Vector2());
        this.mask.setSize(width, height);
        const reach = WIDTH * renderer.getPixelRatio();
        (this.over.uniforms.reach.value as Vector2).set(
            reach / width,
            reach / height
        );
        const { mask: layers } = camera.layers;
        camera.layers.set(OUTLINED_LAYER);
        scene.overrideMaterial = this.flat;
        renderer.setRenderTarget(this.mask);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        scene.overrideMaterial = null;
        camera.layers.mask = layers;

        renderer.autoClear = false;
        renderer.render(this.scene, camera);
        renderer.autoClear = true;
    }

    dispose(): void {
        this.mask.dispose();
        this.flat.dispose();
        this.over.dispose();
        this.quad.geometry.dispose();
    }
}
