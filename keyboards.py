from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton

def main_menu():
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="Начать новый квест!", callback_data="start_quest")],
        [InlineKeyboardButton(text="Ввести промокод", callback_data="enter_promo")]
    ])
    return keyboard

def quest_in_progress_keyboard(choices):
    buttons = [[InlineKeyboardButton(text=choice, callback_data=f"choice_{i}")] for i, choice in enumerate(choices)]
    keyboard = InlineKeyboardMarkup(inline_keyboard=buttons)
    return keyboard

def offer_purchase_keyboard():
    keyboard = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text="Купить (5 квестов / 500 руб)", callback_data="buy_quests")],
        [InlineKeyboardButton(text="Отмена", callback_data="cancel_purchase")]
    ])
    return keyboard
