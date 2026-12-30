//! Draws PDF pages in the browser. A plain C interface: JS puts bytes into memory from `alloc` and passes pointers.
//! A panic traps; the page then starts over with a new instance.

use std::cell::RefCell;

use hayro::hayro_interpret::InterpreterSettings;
use hayro::hayro_syntax::{DecryptionError, LoadPdfError, Pdf};
use hayro::vello_cpu::color::palette::css::WHITE;
use hayro::vello_cpu::peniko::ImageAlphaType;
use hayro::{PixmapSettings, RenderCache, RenderSettings};

const PASSWORD_NEEDED: i32 = -1;
const WRONG_PASSWORD: i32 = -2;
const DAMAGED: i32 = -3;

const MAX_WIDTH: f32 = 4096.0;
const MAX_HEIGHT: f32 = 8192.0;
/// The cache keeps every glyph it has seen, so it starts over after this many pages.
const PAGES_PER_CACHE: u32 = 40;

struct Document {
    cache: RenderCache<'static>,
    drawn: u32,
    /// From `Box::into_raw`, freed on close after `cache`, which borrows from it.
    pdf: *mut Pdf,
}

#[derive(Default)]
struct State {
    documents: Vec<Option<Document>>,
    pixels: Vec<u8>,
    size: (u32, u32),
}

thread_local! {
    static STATE: RefCell<State> = RefCell::default();
}

fn with<T>(action: impl FnOnce(&mut State) -> T) -> T {
    STATE.with_borrow_mut(action)
}

impl State {
    fn pdf(&self, handle: i32) -> Option<&'static Pdf> {
        let document = self.documents.get(usize::try_from(handle).ok()?)?.as_ref()?;
        // SAFETY: the pointer lives until `close`, and no reference outlasts one exported call.
        Some(unsafe { &*document.pdf })
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; len].into_boxed_slice()).cast()
}

/// # Safety
/// `ptr` and `len` are from one `alloc` call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn free(ptr: *mut u8, len: usize) {
    drop(unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)) });
}

/// A handle from 0 up, or a negative status. Takes over the file's memory; the password's stays with the caller.
///
/// # Safety
/// Both pairs are from `alloc`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn open(ptr: *mut u8, len: usize, password: *const u8, password_len: usize) -> i32 {
    let bytes = unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)) }.into_vec();
    let password = unsafe { std::slice::from_raw_parts(password, password_len) };
    let Ok(password) = std::str::from_utf8(password) else { return WRONG_PASSWORD };
    let pdf = match Pdf::new_with_password(bytes, password) {
        Ok(pdf) if !pdf.pages().is_empty() => pdf,
        Err(LoadPdfError::Decryption(DecryptionError::PasswordProtected)) => {
            return if password.is_empty() { PASSWORD_NEEDED } else { WRONG_PASSWORD };
        }
        _ => return DAMAGED,
    };
    let document = Document { cache: RenderCache::new(), drawn: 0, pdf: Box::into_raw(Box::new(pdf)) };
    with(|state| {
        let slot = state.documents.iter().position(Option::is_none).unwrap_or_else(|| {
            state.documents.push(None);
            state.documents.len() - 1
        });
        state.documents[slot] = Some(document);
        slot as i32
    })
}

#[unsafe(no_mangle)]
pub extern "C" fn close(handle: i32) {
    with(|state| {
        let slot = usize::try_from(handle).ok().and_then(|handle| state.documents.get_mut(handle));
        if let Some(Document { cache, pdf, .. }) = slot.and_then(Option::take) {
            drop(cache);
            // SAFETY: made by `Box::into_raw` in `open`; its only borrower is gone.
            drop(unsafe { Box::from_raw(pdf) });
        }
    });
}

#[unsafe(no_mangle)]
pub extern "C" fn page_count(handle: i32) -> usize {
    with(|state| state.pdf(handle).map_or(0, |pdf| pdf.pages().len()))
}

fn page_size(handle: i32, page: usize) -> (f32, f32) {
    with(|state| state.pdf(handle).and_then(|pdf| pdf.pages().get(page)).map_or((0.0, 0.0), |page| page.render_dimensions()))
}

/// In points, as shown: turned and cropped.
#[unsafe(no_mangle)]
pub extern "C" fn page_width(handle: i32, page: usize) -> f32 {
    page_size(handle, page).0
}

#[unsafe(no_mangle)]
pub extern "C" fn page_height(handle: i32, page: usize) -> f32 {
    page_size(handle, page).1
}

/// RGBA pixels, good until the next call to `render`, or null. `width` is in pixels.
#[unsafe(no_mangle)]
pub extern "C" fn render(handle: i32, page: usize, width: u32) -> *const u8 {
    with(|state| {
        state.pixels = Vec::new();
        let Some(page) = state.pdf(handle).and_then(|pdf| pdf.pages().get(page)) else { return std::ptr::null() };
        let Some(Some(document)) = state.documents.get_mut(handle as usize) else { return std::ptr::null() };
        if document.drawn == PAGES_PER_CACHE {
            document.cache = RenderCache::new();
            document.drawn = 0;
        }
        document.drawn += 1;
        let pixmap = hayro::render(
            page,
            &document.cache,
            &InterpreterSettings::default(),
            &RenderSettings::default(),
            &pixmap_settings(page.render_dimensions(), width as f32),
        );
        state.size = (pixmap.width().into(), pixmap.height().into());
        state.pixels = pixmap.take_rgba8(ImageAlphaType::Alpha);
        state.pixels.as_ptr()
    })
}

fn pixmap_settings((page_width, page_height): (f32, f32), width: f32) -> PixmapSettings {
    let scale = (width.clamp(1.0, MAX_WIDTH) / page_width).min(MAX_HEIGHT / page_height);
    // hayro cuts fractions off, so aim just past the whole pixel.
    let along = |side: f32| ((side * scale).round().max(1.0) + 0.01) / side;
    PixmapSettings { x_scale: along(page_width), y_scale: along(page_height), bg_color: WHITE }
}

#[unsafe(no_mangle)]
pub extern "C" fn image_width() -> u32 {
    with(|state| state.size.0)
}

#[unsafe(no_mangle)]
pub extern "C" fn image_height() -> u32 {
    with(|state| state.size.1)
}
