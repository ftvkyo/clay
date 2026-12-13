use std::collections::HashMap;
use std::{collections::HashSet, sync::LazyLock};
use std::hash::{DefaultHasher, Hash, Hasher};
use wasm_bindgen::JsValue;
use js_sys::{Array, Float32Array, Object, Reflect, Uint16Array, Uint8Array, Function};
use crate::{
    math::{BoundingBox, Dimensions},
    render_commands::{
        Border, BorderWidth, Clip, CornerRadii, Rectangle, RenderCommand, RenderCommandConfig, Text,
    },
    Color,
    Clay,
};

// // src/html_renderer.rs
// use wasm_bindgen::prelude::*;

// #[wasm_bindgen(module = "/js/html_renderer.js")]
// extern "C" {
//     #[wasm_bindgen(js_name = HTMLRenderer)]
//     pub struct HTMLRenderer;
// }


pub trait JsSerializable {
    fn to_js(&self) -> Result<Option<JsValue>, JsValue>;
}

impl JsSerializable for () {
    fn to_js(&self) -> Result<Option<JsValue>, JsValue> {
        Ok(None)
    }
}

static WIDTH_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("width"));
static HEIGHT_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("height"));
static X_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("x"));
static Y_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("y"));

pub fn bounding_box_to_js_f(bounding_box: BoundingBox) -> Result<Object, JsValue> {
    let res = Object::new();

    Reflect::set(
        &res,
        &HEIGHT_STR,
        &JsValue::from_f64(bounding_box.height as f64),
    )?;

    Reflect::set(
        &res,
        &WIDTH_STR,
        &JsValue::from_f64(bounding_box.width as f64),
    )?;

    Reflect::set(&res, &X_STR, &JsValue::from_f64(bounding_box.x as f64))?;

    Reflect::set(&res, &Y_STR, &JsValue::from_f64(bounding_box.y as f64))?;

    return Ok(res);
}

pub fn color_to_js(
    color: Color,
    itoa_buf: &mut itoa::Buffer,
    zmij_buf: &mut zmij::Buffer,
) -> JsValue {
    // string of the form "rgba(r,g,b,a)"
    let mut rgba_string = String::with_capacity(21);

    rgba_string.push_str("rgba(");
    rgba_string.push_str(itoa_buf.format(color.r as u8));
    rgba_string.push(',');
    rgba_string.push_str(itoa_buf.format(color.g as u8));
    rgba_string.push(',');
    rgba_string.push_str(itoa_buf.format(color.b as u8));
    rgba_string.push(',');
    rgba_string.push_str(zmij_buf.format_finite(color.a / 255.0));
    rgba_string.push(')');

    return JsValue::from_str(&rgba_string);
}

pub fn corner_radii_to_js(corner_radii: CornerRadii) -> JsValue {
    let arr = Float32Array::new_from_slice(&[
        corner_radii.top_left,
        corner_radii.top_right,
        corner_radii.bottom_right,
        corner_radii.bottom_left,
    ]);
    return JsValue::from(arr);
}

static COLOR_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("color"));
static CORNER_RADII_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("corner_radii"));

pub fn rectangle_to_js(
    rectangle: Rectangle,
    itoa_buf: &mut itoa::Buffer,
    zmij_buf: &mut zmij::Buffer,
) -> Result<Object, JsValue> {
    let res = Object::new();

    Reflect::set(
        &res,
        &COLOR_STR,
        &color_to_js(rectangle.color, itoa_buf, zmij_buf),
    )?;

    Reflect::set(
        &res,
        &CORNER_RADII_STR,
        &corner_radii_to_js(rectangle.corner_radii),
    )?;

    return Ok(res);
}

pub fn border_width_to_js(width: BorderWidth) -> JsValue {
    let arr = Uint16Array::new_from_slice(&[
        width.top,
        width.right,
        width.bottom,
        width.left,
        width.between_children,
    ]);
    return JsValue::from(arr);
}

pub fn border_to_js(
    border: Border,
    itoa_buf: &mut itoa::Buffer,
    zmij_buf: &mut zmij::Buffer,
) -> Result<Object, JsValue> {
    let res = Object::new();

    Reflect::set(
        &res,
        &COLOR_STR,
        &color_to_js(border.color, itoa_buf, zmij_buf),
    )?;

    Reflect::set(
        &res,
        &CORNER_RADII_STR,
        &corner_radii_to_js(border.corner_radii),
    )?;

    Reflect::set(&res, &WIDTH_STR, &border_width_to_js(border.width))?;

    return Ok(res);
}

static TEXT_FORMAT_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("format"));

static TEXT_VALUE_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("value"));

pub fn text_to_js(
    text: Text,
    itoa_buf: &mut itoa::Buffer,
    zmij_buf: &mut zmij::Buffer,
) -> Result<Object, JsValue> {
    let res = Object::new();

    Reflect::set(
        &res,
        &COLOR_STR,
        &color_to_js(text.color, itoa_buf, zmij_buf),
    )?;

    let arr = Uint16Array::new_from_slice(&[
        text.font_id,
        text.font_size,
        text.line_height,
        text.letter_spacing,
    ]);
    Reflect::set(&res, &TEXT_FORMAT_STR, &JsValue::from(arr))?;

    Reflect::set(&res, &TEXT_VALUE_STR, &JsValue::from_str(text.text))?;

    return Ok(res);
}

static HORIZONTAL_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("horizontal"));
static VERTICAL_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("vertical"));

pub fn clip_to_js(clip: Clip) -> Result<Object, JsValue> {
    let res = Object::new();

    Reflect::set(&res, &HORIZONTAL_STR, &JsValue::from_bool(clip.horizontal))?;

    Reflect::set(&res, &VERTICAL_STR, &JsValue::from_bool(clip.vertical))?;

    return Ok(res);
}

static ID_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("id"));
static Z_INDEX_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("z_index"));
static CHANGES_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("changes"));
static BBOX_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("bounding_box"));
static CONFIG_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("config"));

static T_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("t"));

static NONE_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("NONE"));
static RECT_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("RECT"));
static BORDER_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("BORDER"));
static TEXT_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("TEXT"));
static IMG_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("IMG"));
static SCISSOR_START_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("S_START"));
static SCISSOR_END_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("S_END"));
static CUSTOM_STR: LazyLock<JsValue> = LazyLock::new(|| JsValue::from_str("CUSTOM"));

pub fn render_command_to_js<'a, TImageData, TCustomData>(
    cmd: RenderCommand<'a, TImageData, TCustomData>,
    changes: [bool; 3],
    itoa_buf: &mut itoa::Buffer,
    zmij_buf: &mut zmij::Buffer,
) -> Result<Object, JsValue>
where
    TImageData: JsSerializable,
    TCustomData: JsSerializable,
{
    let res = Object::new();

    Reflect::set(&res, &ID_STR, &JsValue::from_f64(cmd.id as f64))?;

    Reflect::set(&res, &Z_INDEX_STR, &JsValue::from_f64(cmd.z_index as f64))?;

    let bbox = bounding_box_to_js_f(cmd.bounding_box)?;

    Reflect::set(&res, &BBOX_STR, &bbox)?;

    Reflect::set(
        &res,
        &CHANGES_STR,
        &Uint8Array::new_from_slice(&[changes[0] as u8, changes[1] as u8, changes[2] as u8]),
    )?;

    match cmd.config {
        RenderCommandConfig::Rectangle(r) => {
            let rect = rectangle_to_js(r, itoa_buf, zmij_buf)?;

            Reflect::set(&res, &CONFIG_STR, &rect)?;

            Reflect::set(&res, &T_STR, &RECT_STR)?;
        }
        RenderCommandConfig::Border(b) => {
            let border = border_to_js(b, itoa_buf, zmij_buf)?;

            Reflect::set(&res, &CONFIG_STR, &border)?;

            Reflect::set(&res, &T_STR, &BORDER_STR)?;
        }
        RenderCommandConfig::Text(t) => {
            let text = text_to_js(t, itoa_buf, zmij_buf)?;

            Reflect::set(&res, &CONFIG_STR, &text)?;

            Reflect::set(&res, &T_STR, &TEXT_STR)?;
        }
        RenderCommandConfig::Image(image_data) => {
            let config = image_data.data.to_js()?;

            if let Some(c) = config{
                Reflect::set(&res, &CONFIG_STR, &c)?;
            }

            Reflect::set(&res, &T_STR, &IMG_STR)?;
        }
        RenderCommandConfig::Custom(custom_data) => {
            let config = custom_data.data.to_js()?;

            if let Some(c) = config{
                Reflect::set(&res, &CONFIG_STR, &c)?;
            }

            Reflect::set(&res, &T_STR, &CUSTOM_STR)?;
        }
        RenderCommandConfig::None() => {
            Reflect::set(&res, &T_STR, &NONE_STR)?;
        }
        RenderCommandConfig::ScissorStart(c) => {
            let clip = clip_to_js(c)?;
            Reflect::set(&res, &CONFIG_STR, &clip)?;
            Reflect::set(&res, &T_STR, &SCISSOR_START_STR)?;
        }
        RenderCommandConfig::ScissorEnd() => {
            Reflect::set(&res, &T_STR, &SCISSOR_END_STR)?;
        }
    };

    return Ok(res);
}

pub fn serialize_changed_render_commands<'a, TImageData, TCustomData>(
    render_commands: impl Iterator<Item = RenderCommand<'a, TImageData, TCustomData>>,
    cmd_cache: &mut HashMap<u64, CommandState>,
) -> (Array, Array)
where
    TImageData: JsSerializable + Hash + 'a,
    TCustomData: JsSerializable + Hash + 'a,
{
    let mut itoa_buf = itoa::Buffer::new();
    let mut zmij_buf = zmij::Buffer::new();

    let arr = Array::new();

    let mut unused_keys: HashSet<u64> = HashSet::with_capacity(cmd_cache.keys().count());
    for k in cmd_cache.keys() {
        unused_keys.insert(k.to_owned());
    }

    let mut previous_id: u32 = 0;
    let mut multi_index: u32 = 0;

    for command in render_commands {
        if command.id == previous_id {
            multi_index += 1;
        } else {
            multi_index = 0;
        }
        previous_id = command.id;

        let id: u64 = ((command.id as u64) << 32) ^ (multi_index as u64);

        unused_keys.remove(&id);

        let cur_hash = calc_command_data_hash(&command);

        let mut pos_change = true;
        let mut size_change = true;
        let mut data_change = true;

        if let Some(old_state) = cmd_cache.get(&id) {
            pos_change = old_state.bounding_box.x != command.bounding_box.x
                || old_state.bounding_box.y != command.bounding_box.y;
            size_change = old_state.bounding_box.width != command.bounding_box.width
                || old_state.bounding_box.height != command.bounding_box.height;
            data_change = old_state.data_hash != cur_hash;
        }

        cmd_cache.insert(
            id,
            CommandState {
                bounding_box: command.bounding_box.clone(),
                data_hash: cur_hash,
                id: command.id,
            },
        );

        arr.push(
            &render_command_to_js(
                command,
                [pos_change, size_change, data_change],
                &mut itoa_buf,
                &mut zmij_buf,
            )
            .unwrap(),
        );
    }

    let del_arr = Array::new_with_length(unused_keys.len() as u32);

    for k in unused_keys {
        let removed = cmd_cache.remove(&k).unwrap();
        del_arr.push(&JsValue::from_f64(removed.id as f64));
    }

    return (arr, del_arr);
}

pub struct CommandState {
    pub bounding_box: BoundingBox,
    pub data_hash: u64,
    pub id: u32,
}

pub fn set_measure_text(clay: &mut Clay, measure_text_callback: Function) {
    clay.set_measure_text_function(move |text, cfg| {
        let arr = Uint16Array::new_from_slice(&[
            cfg.font_id,
            cfg.font_size,
            cfg.line_height,
            cfg.letter_spacing,
            cfg.wrap_mode as u16,
            cfg.alignment as u16,
        ]);

        let mut width: f32 = 20.0;
        let mut height: f32 = 20.0;

        let measurement_res = measure_text_callback.call2(
            &JsValue::NULL,
            &JsValue::from_str(text),
            &JsValue::from(arr),
        );

        if let Ok(measurement_js) = measurement_res {
            if let Ok(w) = Reflect::get_u32(&measurement_js, 0) {
                width = w.as_f64().unwrap() as f32;
            }

            if let Ok(h) = Reflect::get_u32(&measurement_js, 1) {
                height = h.as_f64().unwrap() as f32;
            }
        }

        return Dimensions {
            width: width,
            height: height,
        };
    });
}

pub fn calc_color_hash(color: Color, s: &mut DefaultHasher) {
    color.r.to_bits().hash(s);
    color.g.to_bits().hash(s);
    color.b.to_bits().hash(s);
    color.a.to_bits().hash(s);
}

pub fn calc_corner_radii_hash(corner_radii: &CornerRadii, s: &mut DefaultHasher) {
    corner_radii.top_left.to_bits().hash(s);
    corner_radii.top_right.to_bits().hash(s);
    corner_radii.bottom_right.to_bits().hash(s);
    corner_radii.bottom_left.to_bits().hash(s);
}

pub fn calc_width_hash(width: &BorderWidth, s: &mut DefaultHasher) {
    width.top.hash(s);
    width.bottom.hash(s);
    width.left.hash(s);
    width.right.hash(s);
    width.between_children.hash(s);
}

pub fn calc_command_data_hash<'a, TImageData, TCustomData>(
    cmd: &RenderCommand<'a, TImageData, TCustomData>,
) -> u64
where
    TImageData: Hash,
    TCustomData: Hash,
{
    return match &cmd.config {
        RenderCommandConfig::Rectangle(r) => {
            let mut s = DefaultHasher::new();
            calc_color_hash(r.color, &mut s);
            calc_corner_radii_hash(&r.corner_radii, &mut s);
            return s.finish();
        }
        RenderCommandConfig::Border(b) => {
            let mut s = DefaultHasher::new();
            calc_color_hash(b.color, &mut s);
            calc_corner_radii_hash(&b.corner_radii, &mut s);
            calc_width_hash(&b.width, &mut s);
            return s.finish();
        }
        RenderCommandConfig::Text(t) => {
            let mut s = DefaultHasher::new();
            calc_color_hash(t.color, &mut s);
            t.font_id.hash(&mut s);
            t.font_size.hash(&mut s);
            t.letter_spacing.hash(&mut s);
            t.line_height.hash(&mut s);
            t.text.hash(&mut s);
            return s.finish();
        }
        RenderCommandConfig::Image(image) => {
            let mut s = DefaultHasher::new();
            image.data.hash(&mut s);
            return s.finish();
        }
        RenderCommandConfig::Custom(custom) => {
            let mut s = DefaultHasher::new();
            custom.data.hash(&mut s);
            return s.finish();
        }
        _ => 0,
    };
}

