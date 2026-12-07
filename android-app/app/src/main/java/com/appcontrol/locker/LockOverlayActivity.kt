package com.appcontrol.locker

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.InputFilter
import android.text.InputType
import android.view.Gravity
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import com.google.android.material.button.MaterialButton

class LockOverlayActivity : AppCompatActivity() {

    private lateinit var store: RuleStore
    private lateinit var targetPackage: String
    private lateinit var targetAppName: String
    private lateinit var targetRule: AppRule

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = RuleStore(this)

        targetPackage = intent.getStringExtra(EXTRA_PACKAGE_NAME) ?: run {
            finish()
            return
        }
        targetAppName = intent.getStringExtra(EXTRA_APP_NAME) ?: targetPackage
        targetRule = try {
            AppRule.valueOf(intent.getStringExtra(EXTRA_RULE_NAME) ?: AppRule.BLOCKED.name)
        } catch (_: Exception) {
            AppRule.BLOCKED
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                denyAndGoHome()
            }
        })

        setContentView(buildUi())
    }

    private fun buildUi(): LinearLayout {
        val density = resources.displayMetrics.density
        fun dp(value: Int): Int = (value * density).toInt()

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0E1117"))
            setPadding(dp(24), dp(40), dp(24), dp(32))
            gravity = Gravity.CENTER_HORIZONTAL
        }

        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }
        val brandText = TextView(this).apply {
            text = "App Control Lock Screen"
            setTextColor(Color.parseColor("#A5AAFF"))
            textSize = 13f
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val ruleText = TextView(this).apply {
            text = "Rule: ${targetRule.label}"
            setTextColor(Color.parseColor("#8C95AA"))
            textSize = 13f
        }
        headerRow.addView(brandText)
        headerRow.addView(ruleText)
        root.addView(headerRow)

        val centerBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        }

        val initials = targetAppName
            .split(" ")
            .filter { it.isNotBlank() }
            .take(2)
            .joinToString("") { it.first().uppercaseChar().toString() }
            .ifBlank { "AP" }

        val badge = TextView(this).apply {
            text = initials
            textSize = 24f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#7C83FF"))
                cornerRadius = dp(22).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(dp(76), dp(76)).apply {
                bottomMargin = dp(20)
            }
        }
        centerBox.addView(badge)

        val title = TextView(this).apply {
            text = "$targetAppName is locked"
            textSize = 22f
            setTypeface(null, Typeface.BOLD)
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
        }
        centerBox.addView(title)

        val subtitle = TextView(this).apply {
            text = if (targetRule == AppRule.BLOCKED) {
                "$targetAppName is currently blocked by your App Control rules."
            } else {
                "$targetAppName is set to Always Ask before opening."
            }
            textSize = 14f
            setTextColor(Color.parseColor("#9BA3B8"))
            gravity = Gravity.CENTER
            setPadding(dp(12), dp(8), dp(12), 0)
        }
        centerBox.addView(subtitle)
        root.addView(centerBox)

        val actionsBox = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }

        actionsBox.addView(
            makeButton("Allow Once", "#7C83FF", "#FFFFFF") {
                store.allowOnce(targetPackage, targetAppName)
                finish()
            }
        )

        actionsBox.addView(
            makeButton("Allow for 15 Minutes", "#171B26", "#F1F4FA") {
                store.allowFor15Minutes(targetPackage, targetAppName)
                finish()
            }
        )

        actionsBox.addView(
            makeButton("Allow Always", "#171B26", "#6EE7B7") {
                promptPinForAllowAlways()
            }
        )

        actionsBox.addView(
            makeButton("Deny", "#2A141A", "#FCA5A5") {
                denyAndGoHome()
            }
        )

        root.addView(actionsBox)
        return root
    }

    private fun makeButton(
        label: String,
        bgHex: String,
        textHex: String,
        onClick: () -> Unit
    ): MaterialButton {
        val density = resources.displayMetrics.density
        fun dp(value: Int): Int = (value * density).toInt()
        return MaterialButton(this).apply {
            text = label
            isAllCaps = false
            textSize = 15f
            setTextColor(Color.parseColor(textHex))
            setBackgroundColor(Color.parseColor(bgHex))
            cornerRadius = dp(16)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(52)
            ).apply {
                topMargin = dp(10)
            }
            setOnClickListener { onClick() }
        }
    }

    private fun promptPinForAllowAlways() {
        val savedPin = store.getPin()
        if (savedPin == null) {
            store.setRule(targetPackage, targetAppName, AppRule.ALWAYS_ALLOW)
            finish()
            return
        }

        val input = EditText(this).apply {
            hint = "Enter 4-digit PIN"
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            filters = arrayOf(InputFilter.LengthFilter(4))
        }

        AlertDialog.Builder(this)
            .setTitle("Allow Always")
            .setMessage("Enter your 4-digit PIN to set $targetAppName to Always Allow.")
            .setView(input)
            .setPositiveButton("Confirm") { _, _ ->
                if (input.text.toString() == savedPin) {
                    store.setRule(targetPackage, targetAppName, AppRule.ALWAYS_ALLOW)
                    finish()
                } else {
                    Toast.makeText(this, "Incorrect PIN", Toast.LENGTH_SHORT).show()
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun denyAndGoHome() {
        store.markDenied(targetPackage, targetAppName)
        val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        am?.killBackgroundProcesses(targetPackage)

        val homeIntent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        startActivity(homeIntent)
        finish()
    }

    companion object {
        const val EXTRA_PACKAGE_NAME = "extra_package_name"
        const val EXTRA_APP_NAME = "extra_app_name"
        const val EXTRA_RULE_NAME = "extra_rule_name"
    }
}
