export const quadVertex = `
precision highp float;
in vec3 position;
out vec2 st;
void main(){ st=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
