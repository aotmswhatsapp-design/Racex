/**
 * JavaScript conversion of royal-car-main/preview-panels.html
 * Preserves 100% of Variant A (Smoked Glass) & Variant B (Aura Cream) markup and behavior.
 */

export function renderPreviewPanels() {
  return `
<div class="page">
  <span class="eyebrow">Preview — cart &amp; button restyle</span>
  <h1>Softer <span>glass</span>, rounder controls.</h1>
  <p class="sub">Two readings of the reference. Nothing on the live site has changed. The frosted panels only read correctly over a photo, so both are shown on the blurred shopfront.</p>

  <div class="switcher">
    <button type="button" data-v="a" class="on">A · Smoked Glass (brand)</button>
    <button type="button" data-v="b">B · Aura Cream (reference palette)</button>
  </div>

  <!-- ============ VARIANT A ============ -->
  <section id="v-a" class="variant">
    <div class="stage">
      <div class="stage-bg" aria-hidden="true"></div>
      <div class="btn-row">
        <button class="a-btn primary" type="button">Checkout</button>
        <button class="a-btn frost" type="button">Apply coupon</button>
        <button class="a-btn ghost" type="button">View cart</button>
        <button class="a-btn icon" type="button" aria-label="Back to top">&uarr;</button>
      </div>

      <div class="a-panel">
        <div class="a-panel-head">
          <div>
            <span class="a-eyebrow">Your garage bag</span>
            <h2 class="a-title">Cart</h2>
          </div>
          <button class="a-close" type="button">Close</button>
        </div>

        <div class="a-item">
          <div class="a-thumb"><img src="assets/images/products/dashcam-70mai-a400.png" alt="" onerror="this.style.display='none'" /></div>
          <div>
            <span class="a-brand">70mai</span>
            <p class="a-name">70mai Dash Cam A400 (Front + Rear, 2K)</p>
            <span class="a-unit">&#8377;8,499 each</span>
            <div class="a-controls">
              <div class="stepper">
                <button type="button" aria-label="Decrease">&minus;</button>
                <span class="qty">1</span>
                <button type="button" aria-label="Increase">+</button>
              </div>
              <button class="a-remove" type="button">Remove</button>
            </div>
          </div>
          <div class="a-line">&#8377;8,499</div>
        </div>

        <div class="a-item">
          <div class="a-thumb"><img src="assets/images/products/care-armor-all-protectant-500.png" alt="" onerror="this.style.display='none'" /></div>
          <div>
            <span class="a-brand">Armor All</span>
            <p class="a-name">Armor All Protectant Spray 500ml</p>
            <span class="a-unit">&#8377;649 each</span>
            <div class="a-controls">
              <div class="stepper">
                <button type="button" aria-label="Decrease">&minus;</button>
                <span class="qty">2</span>
                <button type="button" aria-label="Increase">+</button>
              </div>
              <button class="a-remove" type="button">Remove</button>
            </div>
          </div>
          <div class="a-line">&#8377;1,298</div>
        </div>

        <div class="a-summary">
          <div class="a-line-row"><span>Subtotal</span><span>&#8377;9,797</span></div>
          <div class="a-line-row"><span>Delivery (Standard)</span><span>Free</span></div>
          <div class="a-line-row"><span>GST (incl. 18%)</span><span>&#8377;1,494</span></div>
          <div class="a-line-row total"><span>Total</span><span>&#8377;9,797</span></div>
        </div>

        <div style="display:grid; gap:10px; margin-top:16px;">
          <button class="a-btn primary full" type="button">Proceed to checkout</button>
          <button class="a-btn ghost full" type="button">View full cart</button>
        </div>
      </div>
    </div>
    <p class="footnote">Keeps the black + orange brand. Frosted glass, pill radii, round steppers.</p>
  </section>

  <!-- ============ VARIANT B ============ -->
  <section id="v-b" class="variant" hidden>
    <div class="stage tone-cream">
      <div class="stage-bg" aria-hidden="true"></div>
      <div class="btn-row">
        <button class="b-btn primary" type="button">Checkout</button>
        <button class="b-btn soft" type="button">Apply coupon</button>
        <button class="b-btn ghost" type="button">View cart</button>
        <button class="b-btn icon" type="button" aria-label="Back to top">&uarr;</button>
      </div>

      <div class="b-panel">
        <div class="b-panel-head">
          <div>
            <span class="b-eyebrow">Your garage bag</span>
            <h2 class="b-title">Cart</h2>
          </div>
          <button class="b-close" type="button">Close</button>
        </div>

        <div class="b-item">
          <div class="b-thumb"><img src="assets/images/products/dashcam-70mai-a400.png" alt="" onerror="this.style.display='none'" /></div>
          <div>
            <span class="b-brand">70mai</span>
            <p class="b-name">70mai Dash Cam A400 (Front + Rear, 2K)</p>
            <span class="b-unit">&#8377;8,499 each</span>
            <div class="a-controls">
              <div class="b-stepper">
                <button type="button" aria-label="Decrease">&minus;</button>
                <span class="qty">1</span>
                <button type="button" aria-label="Increase">+</button>
              </div>
              <button class="b-remove" type="button">Remove</button>
            </div>
          </div>
          <div class="b-line">&#8377;8,499</div>
        </div>

        <div class="b-item">
          <div class="b-thumb"><img src="assets/images/products/care-armor-all-protectant-500.png" alt="" onerror="this.style.display='none'" /></div>
          <div>
            <span class="b-brand">Armor All</span>
            <p class="b-name">Armor All Protectant Spray 500ml</p>
            <span class="b-unit">&#8377;649 each</span>
            <div class="a-controls">
              <div class="b-stepper">
                <button type="button" aria-label="Decrease">&minus;</button>
                <span class="qty">2</span>
                <button type="button" aria-label="Increase">+</button>
              </div>
              <button class="b-remove" type="button">Remove</button>
            </div>
          </div>
          <div class="b-line">&#8377;1,298</div>
        </div>

        <div class="b-summary">
          <div class="b-line-row"><span>Subtotal</span><span>&#8377;9,797</span></div>
          <div class="b-line-row"><span>Delivery (Standard)</span><span>Free</span></div>
          <div class="b-line-row"><span>GST (incl. 18%)</span><span>&#8377;1,494</span></div>
          <div class="b-line-row total"><span>Total</span><span>&#8377;9,797</span></div>
        </div>

        <div style="display:grid; gap:10px; margin-top:16px;">
          <button class="b-btn primary full" type="button">Proceed to checkout</button>
          <button class="b-btn ghost full" type="button">View full cart</button>
        </div>
      </div>
    </div>
    <p class="footnote">Warm ivory glass, terracotta CTA, brown-black type — closest to your reference.</p>
  </section>
</div>
  `;
}

export function mountPreviewPanels() {
  document.body.innerHTML = renderPreviewPanels();
  const buttons = Array.from(document.querySelectorAll('.switcher button'));
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-v');
      buttons.forEach((b) => b.classList.toggle('on', b === btn));
      document.getElementById('v-a').hidden = v !== 'a';
      document.getElementById('v-b').hidden = v !== 'b';
    });
  });
}
