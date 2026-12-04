/* 仅在读者首次展开时创建图片；不接管图片长按或支付操作。 */
(function () {
  document.querySelectorAll('.writing-support').forEach(function (section) {
    var button = section.querySelector('.writing-support-toggle');
    var reveal = section.querySelector('.writing-support-reveal');
    var source = section.dataset.writingSupportSrc;
    if (!button || !reveal || !source) return;
    var expanded = false, mounted = false, animation = null;

    function mountImage() {
      if (mounted) return;
      var image = document.createElement('img');
      image.alt = '微信赞赏码';
      image.width = Number(section.dataset.writingSupportWidth) || 432;
      image.height = Number(section.dataset.writingSupportHeight) || 432;
      image.decoding = 'async';
      image.addEventListener('error', function () {
        var status = section.querySelector('.writing-support-status');
        status.textContent = '图片未能加载，请点“查看大图”重试。';
        status.hidden = false;
      });
      image.src = source;
      section.querySelector('.writing-support-qr').appendChild(image);
      section.querySelectorAll('.writing-support-actions a').forEach(function (link) {
        link.href = source;
      });
      mounted = true;
    }

    button.addEventListener('click', function () {
      var startHeight = reveal.hidden ? 0 : reveal.getBoundingClientRect().height;
      if (animation) { animation.cancel(); animation = null; }
      expanded = !expanded;
      button.setAttribute('aria-expanded', String(expanded));
      button.textContent = expanded ? '收起' : '支持写作';
      if (expanded) mountImage();
      reveal.hidden = false;
      reveal.inert = !expanded;
      reveal.style.height = 'auto';
      var endHeight = expanded ? reveal.scrollHeight : 0;

      function finish() {
        reveal.hidden = !expanded;
        reveal.style.removeProperty('height');
        reveal.style.removeProperty('overflow');
        animation = null;
      }

      if (!reveal.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        finish();
        return;
      }
      reveal.style.height = startHeight + 'px';
      reveal.style.overflow = 'hidden';
      animation = reveal.animate([
        { height: startHeight + 'px' },
        { height: endHeight + 'px' }
      ], { duration: 220, easing: 'ease-out' });
      animation.onfinish = finish;
    });
    button.hidden = false;
  });
}());
