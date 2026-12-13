/** CSS color string, e.g. "rgba(255,0,0,0.5)". Alpha is normalised to 0..1. */
export type RgbaString = `rgba(${number},${number},${number},${number})`;
export interface BoundingBox {
    x: number;
    y: number;
    width: number;
    height: number;
}
/** [top_left, top_right, bottom_right, bottom_left] */
export type CornerRadii = Float32Array;
/** [top, right, bottom, left, between_children] */
export type BorderWidth = Uint16Array;
/** [font_id, font_size, line_height, letter_spacing] */
export type TextFormat = Uint16Array;
/** [color_changed, config_changed, bounding_box_changed] encoded as 0 | 1 (length 3) */
export type ChangeFlags = Uint8Array;
export interface RectangleConfig {
    color: RgbaString;
    corner_radii: CornerRadii;
}
export interface BorderConfig {
    color: RgbaString;
    corner_radii: CornerRadii;
    width: BorderWidth;
}
export interface TextConfig {
    color: RgbaString;
    format: TextFormat;
    value: string;
}
export interface ClipConfig {
    horizontal: boolean;
    vertical: boolean;
}
interface RenderCommandBase {
    id: number;
    z_index: number;
    bounding_box: BoundingBox;
    changes: ChangeFlags;
    t: string;
}
export interface RectCommand extends RenderCommandBase {
    t: "RECT";
    config: RectangleConfig;
}
export interface BorderCommand extends RenderCommandBase {
    t: "BORDER";
    config: BorderConfig;
}
export interface TextCommand extends RenderCommandBase {
    t: "TEXT";
    config: TextConfig;
}
export interface ScissorStartCommand extends RenderCommandBase {
    t: "S_START";
    config: ClipConfig;
}
export interface ScissorEndCommand extends RenderCommandBase {
    t: "S_END";
}
export interface ImageCommand<T> extends RenderCommandBase {
    t: "IMG";
    config: T;
}
export interface CustomCommand<T> extends RenderCommandBase {
    t: "CUSTOM";
    config: T;
}
export interface NoneCommand extends RenderCommandBase {
    t: "NONE";
}
export interface RenderCommandWithConfig {
    config: any;
}
export type RenderCommand<TImage, TCustom> = RectCommand | BorderCommand | TextCommand | ScissorStartCommand | ScissorEndCommand | NoneCommand | ImageCommand<TImage> | CustomCommand<TCustom>;
export interface Font {
    fontFamily: string;
    fontClass: string[];
    fontStyleMod: (e: HTMLElement, c: RgbaString, f: TextFormat) => void;
}
export declare abstract class HTMLRenderer<TImage = {}, TCustom = {}> {
    elementCache: Map<string, HTMLElement[]>;
    tmp: HTMLElement;
    root: HTMLElement;
    fonts: Font[];
    canvasContext: CanvasRenderingContext2D;
    /**
     *
     * @param {*} root Root html element that clay renders inside of (width and height of this element will be used to dynamically size the viewport)
     * @param {*} tempElement Html element used to set text on to measure it
     */
    constructor(root: HTMLElement, tempElement: HTMLElement, canvasContext: CanvasRenderingContext2D, fonts: Font[]);
    abstract renderImage(config: ImageCommand<TImage>, element: HTMLImageElement): void;
    abstract renderCustom(config: CustomCommand<TCustom>, element: HTMLElement): void;
    setElementBackgroundColorAndRadius(element: HTMLElement, cornerRadius: [number, number, number, number], backgroundColor: string): void;
    renderHtml(renderCommands: RenderCommand<TImage, TCustom>[], deleted: string[]): void;
    makeMeasureText(): (text: string, cfg: TextFormat) => number[];
}
export {};
