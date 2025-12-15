import CText from "@/components/CustomTextCom";
import Input from "@/components/TextInput";
import { getThemeColors } from "@/theme";
import { AtSign, Check, Circle, X } from "lucide-react-native";
import { ActivityIndicator, View } from "react-native";

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

type RuleStatus = "valid" | "invalid" | "neutral" | "checking";
type UsernameStatus = "idle" | "checking" | "available" | "taken";

interface Rule {
  label: string;
  check: (value: string, usernameStatus?: UsernameStatus) => RuleStatus;
}

const RuleIndicator = ({ status, label }: { status: RuleStatus; label: string }) => {
  const colors = {
    valid: { icon: "#4ade80", text: "text-green-400", bg: "bg-green-500/20" },
    invalid: { icon: "#f87171", text: "text-red-400", bg: "bg-red-500/20" },
    neutral: { icon: "#9ca3af", text: "text-gray-400", bg: "bg-gray-500/20" },
    checking: { icon: "#fbbf24", text: "text-yellow-400", bg: "bg-yellow-500/20" },
  };

  return (
    <View className="flex-row items-center gap-sm">
      <CText className={`text-right text-sm font-fsalbert-light ${colors[status].text}`}>
        {label}
      </CText>
      <View className={`w-5 h-5 rounded-full items-center justify-center ${colors[status].bg}`}>
        {status === "checking" ? (
          <ActivityIndicator size={10} color={colors[status].icon} />
        ) : status === "valid" ? (
          <Check size={12} color={colors[status].icon} />
        ) : status === "invalid" ? (
          <X size={12} color={colors[status].icon} />
        ) : (
          <Circle size={12} color={colors[status].icon} />
        )}
      </View>
    </View>
  );
};

export default function ChoseUsername({
  username,
  setUsername,
  loading,
  setLoading,
  validation,
  usernameStatus,
}: {
  username: string;
  setUsername: (username: string) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  validation: ValidationResult;
  usernameStatus: UsernameStatus;
}) {
  const trimmed = username.trim();

  // Define rules with their check functions
  const rules: Rule[] = [
    {
      label: "بين 3-20 حرف",
      check: (v) => {
        if (!v) return "neutral";
        return v.length >= 3 && v.length <= 20 ? "valid" : "invalid";
      },
    },
    {
      label: "يبدأ بحرف إنجليزي",
      check: (v) => {
        if (!v) return "neutral";
        return /^[a-zA-Z]/.test(v) ? "valid" : "invalid";
      },
    },
    {
      label: "أحرف إنجليزية وأرقام و _ فقط",
      check: (v) => {
        if (!v) return "neutral";
        return /^[a-zA-Z0-9_]+$/.test(v) ? "valid" : "invalid";
      },
    },
    {
      label: "بدون __ متتالية",
      check: (v) => {
        if (!v) return "neutral";
        return !/__/.test(v) ? "valid" : "invalid";
      },
    },
    {
      label: "لا ينتهي بـ _",
      check: (v) => {
        if (!v) return "neutral";
        return !/_$/.test(v) ? "valid" : "invalid";
      },
    },
  ];

  // Unique username rule (depends on usernameStatus)
  const getUniqueStatus = (): RuleStatus => {
    if (!trimmed || !validation.isValid) return "neutral";
    if (usernameStatus === "checking") return "checking";
    if (usernameStatus === "available") return "valid";
    if (usernameStatus === "taken") return "invalid";
    return "neutral"; // idle - will be checked when pressing next
  };

  return (
    <View className="flex-1 justify-end">
      <CText className="text-white text-center mx-xl text-3xl font-fsalbert-bold">
        اختر اسم المستخدم
      </CText>
      <View className="mx-xl">
        <Input
          placeholder="اسم المستخدم"
          value={username}
          onChangeText={(text) => setUsername(text.toLowerCase().replace(/\s/g, ""))}
          inputMode="text"
          editable={!loading}
          rightIcon={<AtSign size={24} color={getThemeColors().text.primary} />}
          leftIcon={
            <CText
              className={`text-sm ${
                username.length > 20 ? "text-red-400" : "text-gray-300"
              }`}
            >
              {username.length}/20
            </CText>
          }
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <View className="items-end justify-center gap-sm mx-xl mt-lg">
        {rules.map((rule, index) => (
          <RuleIndicator
            key={index}
            status={rule.check(trimmed)}
            label={rule.label}
          />
        ))}
        {/* Unique username rule */}
        <RuleIndicator
          status={getUniqueStatus()}
          label={
            usernameStatus === "checking"
              ? "جارٍ التحقق..."
              : usernameStatus === "taken"
              ? "اسم المستخدم مستخدم"
              : usernameStatus === "available"
              ? "اسم المستخدم متاح"
              : "اسم فريد (سيتم التحقق)"
          }
        />
      </View>
    </View>
  );
}