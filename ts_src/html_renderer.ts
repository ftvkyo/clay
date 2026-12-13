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
    config: any
}

export type RenderCommand<TImage, TCustom> =
  | RectCommand
  | BorderCommand
  | TextCommand
  | ScissorStartCommand
  | ScissorEndCommand
  | NoneCommand
  | ImageCommand<TImage>
  | CustomCommand<TCustom>;

export interface Font  {
     
    fontFamily: string,
    fontClass: string[],
    fontStyleMod: (e: HTMLElement, c: RgbaString, f: TextFormat) => void;
    
}

export abstract class HTMLRenderer<TImage = {}, TCustom = {}> {
    
    elementCache = new Map<string, HTMLElement[]>()

    tmp: HTMLElement

    root: HTMLElement

    fonts: Font[]

    canvasContext: CanvasRenderingContext2D

    /**
     * 
     * @param {*} root Root html element that clay renders inside of (width and height of this element will be used to dynamically size the viewport)
     * @param {*} tempElement Html element used to set text on to measure it
     */
    constructor(root: HTMLElement, tempElement: HTMLElement, canvasContext: CanvasRenderingContext2D, fonts: Font[], ) {
        this.root = root;
        this.tmp = tempElement;
        this.canvasContext = canvasContext;
        this.fonts = fonts;
    }

    abstract renderImage(config: ImageCommand<TImage>, element: HTMLImageElement): void;

    abstract renderCustom(config: CustomCommand<TCustom>, element: HTMLElement): void;

    setElementBackgroundColorAndRadius(element: HTMLElement, cornerRadius: [number, number, number, number], backgroundColor: string) {

        element.style.backgroundColor = backgroundColor;

        if (cornerRadius[0] > 0) {
            element.style.borderTopLeftRadius = cornerRadius[0] + 'px';
        }
        if (cornerRadius[1] > 0) {
            element.style.borderTopRightRadius = cornerRadius[1]+ 'px';
        }
        if (cornerRadius[2] > 0) {
            element.style.borderBottomLeftRadius = cornerRadius[2] + 'px';
        }
        if (cornerRadius[3] > 0) {
            element.style.borderBottomRightRadius = cornerRadius[3] + 'px';
        }
    }

    renderHtml(renderCommands: RenderCommand<TImage, TCustom>[], deleted: string[]) {

        // console.log(renderCommands)

        const elementCache = this.elementCache;

        for(const id of deleted){
            
            const elements = elementCache.get(id);

            if (!elements)
                continue;

            for(let e of elements)
                e.remove()

            elementCache.delete(id)
        }

        let scissorStack = [{ nextAllocation: { x: 0, y: 0, bbox_change: false }, element: this.root, nextElementIndex: 0}];
        let previousId = 0;
        let multiIndex = 0;
        let cacheElem: HTMLElement[] | undefined = undefined;

        for (const renderCommand of renderCommands) {

            let parentElement = scissorStack[scissorStack.length - 1];
            let element = null;
            let isMultiConfigElement = previousId === renderCommand.id;

            if(isMultiConfigElement)
                multiIndex++
            else
                multiIndex = 0

            // Re-use cache element in case off multi config element
            if(!isMultiConfigElement){

                cacheElem = elementCache.get(renderCommand.id.toString());

                if(!cacheElem) {
                    cacheElem = []
                    elementCache.set(renderCommand.id.toString(), cacheElem);
                }
            }

            // Element not in cache yet -> create
            if (cacheElem!.length <= multiIndex){

                let elementType = 'div';
                switch (renderCommand.t) {
                    // case CLAY_RENDER_COMMAND_TYPE_TEXT:
                    // case CLAY_RENDER_COMMAND_TYPE_RECTANGLE: {
                    //     break;
                    // }
                    case "IMG": {
                        elementType = 'IMG'; break;
                    }
                    default: break;
                }

                element = document.createElement(elementType);
                element.id = renderCommand.id.toString();
                
                if (renderCommand.t === "S_START") {
                    element.style.overflow = 'hidden';
                }

                cacheElem![multiIndex] = element;
            
            } else {
                element = cacheElem![multiIndex];
            }

            let orderChange = !isMultiConfigElement && Array.prototype.indexOf.call(parentElement.element.children, element) !== parentElement.nextElementIndex

            if (orderChange) {
                if (parentElement.nextElementIndex === 0) {
                    parentElement.element.insertAdjacentElement('afterbegin', element);
                } else {
                    let x: ChildNode;
                    parentElement.element.childNodes[Math.min(parentElement.nextElementIndex - 1, parentElement.element.childNodes.length - 1)].after(element) // .insertAdjacentElement('afterend', element);
                }
            }

            if (!isMultiConfigElement) {
                parentElement.nextElementIndex++;
            }

            previousId = renderCommand.id;

            let parent_change = parentElement.nextAllocation.bbox_change ?? false;

            let bbox_change = false;

            if (renderCommand.changes[0] > 0 || orderChange || parent_change){
                let offsetX = parentElement?.nextAllocation.x ?? 0;
                let offsetY = parentElement?.nextAllocation.y ?? 0;

                const posX = Math.round(renderCommand.bounding_box.x - offsetX)
                const posY = Math.round(renderCommand.bounding_box.y - offsetY)

                element.style.zIndex = renderCommand.z_index.toString();

                element.style.transform = `translate(${posX}px, ${posY}px)`

                bbox_change = true;
            }
        
            if (renderCommand.changes[1] > 0){
                element.style.width = Math.round(renderCommand.bounding_box.width) + 'px';
                element.style.height = Math.round(renderCommand.bounding_box.height) + 'px';

                bbox_change = true;
            }

            switch(renderCommand.t){
                case ("S_START"): {
                    scissorStack.push({ nextAllocation: { x: renderCommand.bounding_box.x, y: renderCommand.bounding_box.y, bbox_change: bbox_change }, element, nextElementIndex: 0 });
                    break;
                }
                case ("S_END"): {
                    scissorStack.splice(scissorStack.length - 1, 1);
                    break;
                }
            }

            if (renderCommand.changes[2] <= 0)
                continue;

            let config = (renderCommand as RenderCommandWithConfig).config;

            // note: commandType is packed to uint8_t and has 3 garbage bytes of padding
            switch (renderCommand.t) {
                case ('NONE'): {
                    break;
                }
                case ('RECT'): {

                    this.setElementBackgroundColorAndRadius(element, config.corner_radii, config.color);

                    break;
                }
                case ('BORDER'): {
                    let color = config.color;

                    if (config.width[0] > 0) {
                        element.style.borderTop = `${config.width[0]}px solid ${color}`
                    }
                    if (config.width[1] > 0) {
                        element.style.borderRight = `${config.width[1]}px solid ${color}`
                    }
                    if (config.width[2]> 0) {
                        element.style.borderBottom = `${config.width[2]}px solid ${color}`
                    }
                    if (config.width[3] > 0) {
                        element.style.borderLeft = `${config.width[3]}px solid ${color}`
                    }
                    if (config.corner_radii[0] > 0) {
                        element.style.borderTopLeftRadius = config.corner_radii[0] + 'px';
                    }
                    if (config.corner_radii[1] > 0) {
                        element.style.borderTopRightRadius = config.corner_radii[0] + 'px';
                    }
                    if (config.corner_radii[2] > 0) {
                        element.style.borderBottomLeftRadius = config.corner_radii[0] + 'px';
                    }
                    if (config.corner_radii[3] > 0) {
                        element.style.borderBottomRightRadius = config.corner_radii[0] + 'px';
                    }
                    break;
                }
                case ('TEXT'): {

                    
                    const GLOBAL_FONT_SCALING_FACTOR = 1;
                    const config = renderCommand.config;
                
                    element.className = 'text';
                    let fontSize = Math.round(config.format[1] * GLOBAL_FONT_SCALING_FACTOR);
                    element.style.color = config.color;

                    element.style.fontFamily = this.fonts[config.format[0]].fontFamily;

                    element.style.fontSize = fontSize + 'px';

                    this.fonts[config.format[0]].fontStyleMod(element, config.color, config.format)

                    // Toki pona:

                    let text = config.value

                    text = text.replace('<tp>', '<span style="font-family:NasinNanpa;">')
                    text = text.replace('</tp>', '</span>')


                    // console.log(config)
                    element.innerHTML = text;

                    break;
                }
                case ("S_START"): {
                    let config = renderCommand.config;
                    
                    if (config.horizontal) {
                        element.style.overflowX = 'scroll';
                        element.style.pointerEvents = 'auto';
                    }
                    if (config.vertical) {
                        element.style.overflowY = 'scroll';
                        element.style.pointerEvents = 'auto';
                    }   
                    break;
                }
                
                case "S_END":
                    break;

                case ("IMG"): {

                    this.renderImage(renderCommand, element as HTMLImageElement);
                    break;
                }
                case ("CUSTOM"): {
                    
                    this.renderCustom(renderCommand, element);
                    break;
                }
            }
        }
    }

    makeMeasureText(){

        const tmp = this.tmp;
        const ctx = this.canvasContext;

        let measureText = (text: string, cfg: TextFormat) => {
            
            tmp.innerHTML = text
            const strippedText = tmp.textContent || tmp.innerText || ""

            ctx.font = `${Math.round(cfg[1])}px ${this.fonts[cfg[0]].fontFamily}`;
            
            let metrics = ctx.measureText(strippedText);

            return [ metrics.width, metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent ];
        }

        return measureText;
    }
}