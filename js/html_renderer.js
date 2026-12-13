var HTMLRenderer = /** @class */ (function () {
    /**
     *
     * @param {*} root Root html element that clay renders inside of (width and height of this element will be used to dynamically size the viewport)
     * @param {*} tempElement Html element used to set text on to measure it
     */
    function HTMLRenderer(root, tempElement, canvasContext, fonts) {
        this.elementCache = new Map();
        this.root = root;
        this.tmp = tempElement;
        this.canvasContext = canvasContext;
        this.fonts = fonts;
    }
    HTMLRenderer.prototype.setElementBackgroundColorAndRadius = function (element, cornerRadius, backgroundColor) {
        element.style.backgroundColor = backgroundColor;
        if (cornerRadius[0] > 0) {
            element.style.borderTopLeftRadius = cornerRadius[0] + 'px';
        }
        if (cornerRadius[1] > 0) {
            element.style.borderTopRightRadius = cornerRadius[1] + 'px';
        }
        if (cornerRadius[2] > 0) {
            element.style.borderBottomLeftRadius = cornerRadius[2] + 'px';
        }
        if (cornerRadius[3] > 0) {
            element.style.borderBottomRightRadius = cornerRadius[3] + 'px';
        }
    };
    HTMLRenderer.prototype.renderHtml = function (renderCommands, deleted) {
        // console.log(renderCommands)
        var _a, _b, _c;
        var elementCache = this.elementCache;
        for (var _i = 0, deleted_1 = deleted; _i < deleted_1.length; _i++) {
            var id = deleted_1[_i];
            var elements = elementCache.get(id);
            if (!elements)
                continue;
            for (var _d = 0, elements_1 = elements; _d < elements_1.length; _d++) {
                var e = elements_1[_d];
                e.remove();
            }
            elementCache.delete(id);
        }
        var scissorStack = [{ nextAllocation: { x: 0, y: 0, bbox_change: false }, element: this.root, nextElementIndex: 0 }];
        var previousId = 0;
        var multiIndex = 0;
        var cacheElem = undefined;
        for (var _e = 0, renderCommands_1 = renderCommands; _e < renderCommands_1.length; _e++) {
            var renderCommand = renderCommands_1[_e];
            var parentElement = scissorStack[scissorStack.length - 1];
            var element = null;
            var isMultiConfigElement = previousId === renderCommand.id;
            if (isMultiConfigElement)
                multiIndex++;
            else
                multiIndex = 0;
            // Re-use cache element in case off multi config element
            if (!isMultiConfigElement) {
                cacheElem = elementCache.get(renderCommand.id.toString());
                if (!cacheElem) {
                    cacheElem = [];
                    elementCache.set(renderCommand.id.toString(), cacheElem);
                }
            }
            // Element not in cache yet -> create
            if (cacheElem.length <= multiIndex) {
                var elementType = 'div';
                switch (renderCommand.t) {
                    // case CLAY_RENDER_COMMAND_TYPE_TEXT:
                    // case CLAY_RENDER_COMMAND_TYPE_RECTANGLE: {
                    //     break;
                    // }
                    case "IMG": {
                        elementType = 'IMG';
                        break;
                    }
                    default: break;
                }
                element = document.createElement(elementType);
                element.id = renderCommand.id.toString();
                if (renderCommand.t === "S_START") {
                    element.style.overflow = 'hidden';
                }
                cacheElem[multiIndex] = element;
            }
            else {
                element = cacheElem[multiIndex];
            }
            var orderChange = !isMultiConfigElement && Array.prototype.indexOf.call(parentElement.element.children, element) !== parentElement.nextElementIndex;
            if (orderChange) {
                if (parentElement.nextElementIndex === 0) {
                    parentElement.element.insertAdjacentElement('afterbegin', element);
                }
                else {
                    var x = void 0;
                    parentElement.element.childNodes[Math.min(parentElement.nextElementIndex - 1, parentElement.element.childNodes.length - 1)].after(element); // .insertAdjacentElement('afterend', element);
                }
            }
            if (!isMultiConfigElement) {
                parentElement.nextElementIndex++;
            }
            previousId = renderCommand.id;
            var parent_change = (_a = parentElement.nextAllocation.bbox_change) !== null && _a !== void 0 ? _a : false;
            var bbox_change = false;
            if (renderCommand.changes[0] > 0 || orderChange || parent_change) {
                var offsetX = (_b = parentElement === null || parentElement === void 0 ? void 0 : parentElement.nextAllocation.x) !== null && _b !== void 0 ? _b : 0;
                var offsetY = (_c = parentElement === null || parentElement === void 0 ? void 0 : parentElement.nextAllocation.y) !== null && _c !== void 0 ? _c : 0;
                var posX = Math.round(renderCommand.bounding_box.x - offsetX);
                var posY = Math.round(renderCommand.bounding_box.y - offsetY);
                element.style.zIndex = renderCommand.z_index.toString();
                element.style.transform = "translate(".concat(posX, "px, ").concat(posY, "px)");
                bbox_change = true;
            }
            if (renderCommand.changes[1] > 0) {
                element.style.width = Math.round(renderCommand.bounding_box.width) + 'px';
                element.style.height = Math.round(renderCommand.bounding_box.height) + 'px';
                bbox_change = true;
            }
            switch (renderCommand.t) {
                case ("S_START"): {
                    scissorStack.push({ nextAllocation: { x: renderCommand.bounding_box.x, y: renderCommand.bounding_box.y, bbox_change: bbox_change }, element: element, nextElementIndex: 0 });
                    break;
                }
                case ("S_END"): {
                    scissorStack.splice(scissorStack.length - 1, 1);
                    break;
                }
            }
            if (renderCommand.changes[2] <= 0)
                continue;
            var config = renderCommand.config;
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
                    var color = config.color;
                    if (config.width[0] > 0) {
                        element.style.borderTop = "".concat(config.width[0], "px solid ").concat(color);
                    }
                    if (config.width[1] > 0) {
                        element.style.borderRight = "".concat(config.width[1], "px solid ").concat(color);
                    }
                    if (config.width[2] > 0) {
                        element.style.borderBottom = "".concat(config.width[2], "px solid ").concat(color);
                    }
                    if (config.width[3] > 0) {
                        element.style.borderLeft = "".concat(config.width[3], "px solid ").concat(color);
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
                    var GLOBAL_FONT_SCALING_FACTOR = 1;
                    var config_1 = renderCommand.config;
                    element.className = 'text';
                    var fontSize = Math.round(config_1.format[1] * GLOBAL_FONT_SCALING_FACTOR);
                    element.style.color = config_1.color;
                    element.style.fontFamily = this.fonts[config_1.format[0]].fontFamily;
                    element.style.fontSize = fontSize + 'px';
                    this.fonts[config_1.format[0]].fontStyleMod(element, config_1.color, config_1.format);
                    // Toki pona:
                    var text = config_1.value;
                    text = text.replace('<tp>', '<span style="font-family:NasinNanpa;">');
                    text = text.replace('</tp>', '</span>');
                    // console.log(config)
                    element.innerHTML = text;
                    break;
                }
                case ("S_START"): {
                    var config_2 = renderCommand.config;
                    if (config_2.horizontal) {
                        element.style.overflowX = 'scroll';
                        element.style.pointerEvents = 'auto';
                    }
                    if (config_2.vertical) {
                        element.style.overflowY = 'scroll';
                        element.style.pointerEvents = 'auto';
                    }
                    break;
                }
                case "S_END":
                    break;
                case ("IMG"): {
                    this.renderImage(renderCommand, element);
                    break;
                }
                case ("CUSTOM"): {
                    this.renderCustom(renderCommand, element);
                    break;
                }
            }
        }
    };
    HTMLRenderer.prototype.makeMeasureText = function () {
        var _this = this;
        var tmp = this.tmp;
        var ctx = this.canvasContext;
        var measureText = function (text, cfg) {
            tmp.innerHTML = text;
            var strippedText = tmp.textContent || tmp.innerText || "";
            ctx.font = "".concat(Math.round(cfg[1]), "px ").concat(_this.fonts[cfg[0]].fontFamily);
            var metrics = ctx.measureText(strippedText);
            return [metrics.width, metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent];
        };
        return measureText;
    };
    return HTMLRenderer;
}());
export { HTMLRenderer };
//# sourceMappingURL=html_renderer.js.map