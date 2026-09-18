# src/services/discount.py
def apply_discount(price, percent):
    reduction = price * (percent / 100)
    return price - reduction

def get_discount_tier(total):
    if total > 5000:
        return 20
    elif total > 2000:
        return 10
    return 5

def compute_final_price(price, total):
    tier = get_discount_tier(total)
    return apply_discount(price, tier)

