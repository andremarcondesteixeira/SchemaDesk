// The arithmetic on widths and positions in pixels. Pure functions, tested without a page.
import { describe, expect, it } from 'vitest';
import {
    addPixelWidths, getPercentageOfPixelWidth, getWidthAfterPointerMoved, limitPixelWidth, subtractPixelWidths,
    toPixelPosition, toPixelWidth,
} from './pixels';

describe('addPixelWidths and subtractPixelWidths', () => {
    it('give the width of two things side by side, and the width that is left once one is taken away', () => {
        expect(addPixelWidths(toPixelWidth(384), toPixelWidth(616))).toBe(1000);
        expect(subtractPixelWidths(toPixelWidth(1000), toPixelWidth(160))).toBe(840);
    });

    it('subtractPixelWidths goes below zero when there is more to take away than there is', () => {
        expect(subtractPixelWidths(toPixelWidth(100), toPixelWidth(160))).toBe(-60);
    });
});

describe('getWidthAfterPointerMoved', () => {
    it('makes the width as much wider as the pointer went to the right, and as much narrower as it went to the left', () => {
        expect(getWidthAfterPointerMoved(toPixelWidth(384), toPixelPosition(390), toPixelPosition(490))).toBe(484);
        expect(getWidthAfterPointerMoved(toPixelWidth(384), toPixelPosition(390), toPixelPosition(290))).toBe(284);
        expect(getWidthAfterPointerMoved(toPixelWidth(384), toPixelPosition(390), toPixelPosition(390))).toBe(384);
    });
});

describe('limitPixelWidth', () => {
    const NARROWEST = toPixelWidth(160);
    const WIDEST = toPixelWidth(840);

    it('leaves a width that is within the limits as it is', () => {
        expect(limitPixelWidth(toPixelWidth(400), NARROWEST, WIDEST)).toBe(400);
        expect(limitPixelWidth(NARROWEST, NARROWEST, WIDEST)).toBe(160);
        expect(limitPixelWidth(WIDEST, NARROWEST, WIDEST)).toBe(840);
    });

    it('brings a width that is outside the limits back to the nearest limit', () => {
        expect(limitPixelWidth(toPixelWidth(20), NARROWEST, WIDEST)).toBe(160);
        expect(limitPixelWidth(toPixelWidth(2000), NARROWEST, WIDEST)).toBe(840);
    });

    it('lets the narrowest allowed win when the widest allowed is narrower than it', () => {
        expect(limitPixelWidth(toPixelWidth(400), NARROWEST, toPixelWidth(90))).toBe(160);
        expect(limitPixelWidth(toPixelWidth(20), NARROWEST, toPixelWidth(-60))).toBe(160);
    });
});

describe('getPercentageOfPixelWidth', () => {
    it('gives the share of the whole that the part is, in percent, rounded to a whole number', () => {
        expect(getPercentageOfPixelWidth(toPixelWidth(500), toPixelWidth(1000))).toBe(50);
        expect(getPercentageOfPixelWidth(toPixelWidth(384), toPixelWidth(1000))).toBe(38);
        expect(getPercentageOfPixelWidth(toPixelWidth(1), toPixelWidth(3))).toBe(33);
        expect(getPercentageOfPixelWidth(toPixelWidth(1000), toPixelWidth(1000))).toBe(100);
    });
});
